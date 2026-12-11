import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buildSegment } from '../services/api';
import { Sparkles, Users, Code, AlertCircle, ArrowRight, Copy, Check } from 'lucide-react';

const SUGGESTIONS = [
  'High value customers from Delhi',
  'Customers likely to churn',
  "Haven't bought in 3 months",
  'Customers who spent more than 5000 in Mumbai',
];

const AudienceBuilder = () => {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleBuild = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await buildSegment(prompt.trim());
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Error building segment. Make sure the server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyQuery = async () => {
    if (!result?.query) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(result.query, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 mb-2">
          <Sparkles size={12} /> Natural Language Segmentation
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          AI Audience Builder
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Describe your target audience in plain English, and AI will translate it into a live MongoDB segment.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800">
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
          Who do you want to target?
        </label>
        <div className="relative">
          <textarea
            className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl p-4 pl-11 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none transition-all min-h-[120px] resize-none text-sm"
            placeholder="e.g., 'Customers who spent more than ₹5000 and haven't ordered in 60 days'"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <Sparkles className="absolute top-4 left-3.5 text-indigo-500/70" size={18} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 mb-6">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Try:</span>
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setPrompt(suggestion)}
              className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors border border-slate-200/80 dark:border-slate-700 cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2.5 text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-4 py-3">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleBuild}
          disabled={loading || !prompt.trim()}
          className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-600/20 disabled:opacity-50 text-sm cursor-pointer"
        >
          <Sparkles size={17} />
          {loading ? 'Analyzing audience…' : 'Generate Segment'}
        </button>
      </div>

      {result && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Users size={22} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {result.audienceCount} {result.audienceCount === 1 ? 'Customer' : 'Customers'} Matched
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Segment ready for campaign targeting
                </p>
              </div>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 self-start sm:self-auto">
              Ready to Target
            </span>
          </div>

          <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800 font-mono text-xs sm:text-sm overflow-x-auto">
            <div className="flex items-center justify-between text-xs mb-2.5 font-sans text-slate-400">
              <span className="flex items-center gap-1.5">
                <Code size={14} /> Generated MongoDB Query
              </span>
              <button
                type="button"
                onClick={handleCopyQuery}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="leading-relaxed">{JSON.stringify(result.query, null, 2)}</pre>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                navigate('/campaigns/new', {
                  state: { segmentPrompt: prompt, segmentQuery: result.query },
                })
              }
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all cursor-pointer"
            >
              Create Campaign for this Segment
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AudienceBuilder;
