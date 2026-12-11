import { useState } from 'react';
import { buildSegment, generateCampaignContent, launchCampaign } from '../services/api';
import {
  Sparkles,
  Send,
  Target,
  Mail,
  MessageCircle,
  Smartphone,
  MessagesSquare,
  AlertCircle,
  Eye,
  Users,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const CHANNELS = [
  { id: 'Email', label: 'Email', icon: Mail },
  { id: 'WhatsApp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'SMS', label: 'SMS', icon: Smartphone },
  { id: 'RCS', label: 'RCS', icon: MessagesSquare },
];

const GOAL_EXAMPLES = [
  'Winback inactive customers with a 20% discount',
  'Promote our summer collection to high spenders',
  'Reward VIP loyalty members with early access',
];

const CampaignBuilder = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const segmentFromAudience = location.state?.segmentQuery;
  const [goal, setGoal] = useState(location.state?.segmentPrompt || '');
  const [loading, setLoading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [campaign, setCampaign] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!goal.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await generateCampaignContent(goal.trim());
      setCampaign(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Error generating campaign. Make sure the server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunch = async () => {
    setLaunching(true);
    setError('');
    try {
      let targetSegment = segmentFromAudience;
      if (!targetSegment) {
        const segmentResponse = await buildSegment(campaign.targetSegmentDescription || goal);
        targetSegment = segmentResponse?.data?.query || {};
      }
      await launchCampaign({
        name: campaign.name,
        goal,
        subjectLine: campaign.subjectLine,
        message: campaign.message,
        channel: campaign.recommendedChannel,
        targetSegment,
      });
      navigate('/campaigns');
    } catch (err) {
      setError(err.response?.data?.message || 'Error launching campaign. Make sure the server is running.');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header + Stepper */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 mb-2">
            <Sparkles size={12} /> AI Copy &amp; Channel Studio
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            AI Campaign Builder
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Describe your objective and let AI craft personalized copy, subject lines, and channel selection.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <span
            className={`px-3 py-1.5 rounded-full border ${
              !campaign
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
            }`}
          >
            1. Define Goal
          </span>
          <span className="text-slate-300 dark:text-slate-700">→</span>
          <span
            className={`px-3 py-1.5 rounded-full border ${
              campaign
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
          >
            2. Review &amp; Launch
          </span>
        </div>
      </div>

      {!campaign ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-500/15 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-indigo-100 dark:border-indigo-500/20">
            <Target size={28} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            What is your campaign goal?
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-lg mx-auto">
            Tell AI what outcome you want — e.g., reactivating churned customers, announcing a flash sale, or rewarding VIPs.
          </p>

          {segmentFromAudience && (
            <div className="max-w-xl mx-auto mb-5 flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <Users size={14} />
              Custom segment attached from Audience Builder
            </div>
          )}

          <div className="max-w-xl mx-auto mb-4">
            <textarea
              className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none transition-all min-h-[110px] resize-none text-sm"
              placeholder="Type your campaign goal here..."
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>

          <div className="max-w-xl mx-auto flex flex-wrap justify-center gap-2 mb-6">
            {GOAL_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setGoal(ex)}
                className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>

          {error && (
            <div className="max-w-xl mx-auto mb-5 flex items-center gap-2.5 text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-4 py-3 text-left">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !goal.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-7 py-3 rounded-xl font-semibold shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 inline-flex items-center gap-2 text-sm cursor-pointer"
          >
            <Sparkles size={18} />
            {loading ? 'AI is crafting your campaign…' : 'Generate Campaign'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Editor */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-indigo-50/80 to-slate-50 dark:from-indigo-950/30 dark:to-slate-900">
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1 flex items-center gap-1">
                <Sparkles size={12} /> AI Draft — Editable
              </p>
              <input
                type="text"
                value={campaign.name}
                onChange={(e) => setCampaign({ ...campaign, name: e.target.value })}
                className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white bg-transparent border-none outline-none focus:ring-0 p-0 w-full"
              />
            </div>

            <div className="p-6 space-y-5">
              {/* Channel selector pills */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Delivery Channel
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHANNELS.map((ch) => {
                    const Icon = ch.icon;
                    const active = campaign.recommendedChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setCampaign({ ...campaign, recommendedChannel: ch.id })}
                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        <Icon size={15} />
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                  Subject Line
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  value={campaign.subjectLine}
                  onChange={(e) => setCampaign({ ...campaign, subjectLine: e.target.value })}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Message Content
                  </label>
                  <span className="text-[11px] text-slate-400">Use [Name] for personalization</span>
                </div>
                <textarea
                  className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 min-h-[140px] resize-none"
                  value={campaign.message}
                  onChange={(e) => setCampaign({ ...campaign, message: e.target.value })}
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-4 py-2.5">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCampaign(null)}
                  className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleLaunch}
                  disabled={launching}
                  className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm shadow-indigo-600/20 transition-all inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send size={16} />
                  {launching ? 'Launching…' : 'Launch Campaign'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview & Audience */}
          <div className="space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
                <Eye size={14} /> Customer Preview
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Channel: {campaign.recommendedChannel}</span>
                  <span>To: Aarav</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {(campaign.subjectLine || '').replace(/\[Name\]/g, 'Aarav')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {(campaign.message || '').replace(/\[Name\]/g, 'Aarav')}
                </p>
              </div>
            </div>

            <div className="bg-indigo-50/70 dark:bg-indigo-500/10 rounded-2xl p-5 border border-indigo-200/70 dark:border-indigo-500/25">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 mb-1.5">
                <Users size={14} /> Target Audience
              </div>
              <p className="text-sm text-indigo-900 dark:text-indigo-100 leading-relaxed">
                {segmentFromAudience
                  ? `Custom segment from Audience Builder (${goal || 'selected query'})`
                  : campaign.targetSegmentDescription}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignBuilder;
