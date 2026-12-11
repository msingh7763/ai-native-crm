const Customer = require('../models/Customer');
const { generateMongoQueryFromPrompt } = require('../services/aiService');
const { sanitizeQuery } = require('../utils/querySanitizer');

const ALL_AUDIENCE_REGEX = /\b(all(\s+customers|\s+users|\s+audience)?|everyone|every\s+customer|entire\s+audience|selected\s+audience)\b/i;

const NO_FILTER_MESSAGE =
  'Could not identify an audience filter in your prompt. Try specifying spend (e.g. "spent > 5000"), city (e.g. "from Mumbai"), inactivity (e.g. "inactive for 60 days"), or "all customers".';

const isAllAudiencePrompt = (prompt) => ALL_AUDIENCE_REGEX.test(prompt.trim());

const isEmptyQuery = (query) => !query || Object.keys(query).length === 0;

exports.buildSegment = async (req, res) => {
  try {
    const { prompt } = req.body;
    const trimmedPrompt = typeof prompt === 'string' ? prompt.trim() : '';
    if (!trimmedPrompt) {
      return res.status(400).json({ message: 'Please enter an audience description.' });
    }

    const allowAll = isAllAudiencePrompt(trimmedPrompt);

    // Try Gemini if key is set
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key') {
      try {
        const query = await generateMongoQueryFromPrompt(trimmedPrompt);

        if (query && typeof query === 'object' && query._error) {
          return res.json({
            segmentName: `Segment: ${trimmedPrompt}`,
            query: {},
            audienceCount: 0,
            matched: false,
            message: query._error,
          });
        }

        const safeQuery = sanitizeQuery(query);
        if (isEmptyQuery(safeQuery) && !allowAll) {
          return res.json({
            segmentName: `Segment: ${trimmedPrompt}`,
            query: {},
            audienceCount: 0,
            matched: false,
            message: NO_FILTER_MESSAGE,
          });
        }

        const customers = await Customer.find(safeQuery);
        return res.json({
          segmentName: `Segment: ${trimmedPrompt}`,
          query: safeQuery,
          audienceCount: customers.length,
        });
      } catch (aiErr) {
        console.warn('[AI] Gemini failed, using fallback:', aiErr.message);
      }
    }

    // Fallback — keyword-based heuristic parser
    const lowerPrompt = trimmedPrompt.toLowerCase();
    const dummyQuery = {};

    if (
      lowerPrompt.includes('spent') ||
      lowerPrompt.includes('spend') ||
      lowerPrompt.includes('value') ||
      lowerPrompt.includes('vip')
    ) {
      const amountMatch = lowerPrompt.match(/\d+/);
      const amount = amountMatch ? parseInt(amountMatch[0], 10) : 5000;
      if (lowerPrompt.includes('less') || lowerPrompt.includes('under') || lowerPrompt.includes('below')) {
        dummyQuery.totalSpent = { $lt: amount };
      } else {
        dummyQuery.totalSpent = { $gt: amount };
      }
    }

    const cityMatch = trimmedPrompt.match(/(?:from|in|city)\s+(?!the\b|last\b|past\b|recent\b)([a-z]{2,})/i);
    if (cityMatch) {
      dummyQuery.city = { $regex: cityMatch[1], $options: 'i' };
    }

    if (
      lowerPrompt.includes('inactive') ||
      lowerPrompt.includes("haven't") ||
      lowerPrompt.includes('days') ||
      lowerPrompt.includes('month') ||
      lowerPrompt.includes('churn')
    ) {
      const daysMatch = lowerPrompt.match(/(\d+)\s*days?/);
      const monthsMatch = lowerPrompt.match(/(\d+)\s*months?/);
      const days = daysMatch
        ? parseInt(daysMatch[1], 10)
        : monthsMatch
        ? parseInt(monthsMatch[1], 10) * 30
        : 60;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      dummyQuery.lastOrderDate = { $lt: cutoff };
    } else if (lowerPrompt.includes('recent') || lowerPrompt.includes('active')) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);
      dummyQuery.lastOrderDate = { $gte: cutoff };
    }

    if (isEmptyQuery(dummyQuery) && !allowAll) {
      return res.json({
        segmentName: `Segment: ${trimmedPrompt}`,
        query: {},
        audienceCount: 0,
        matched: false,
        message: NO_FILTER_MESSAGE,
      });
    }

    const customers = await Customer.find(dummyQuery);
    return res.json({
      segmentName: `Segment: ${trimmedPrompt}`,
      query: dummyQuery,
      audienceCount: customers.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
