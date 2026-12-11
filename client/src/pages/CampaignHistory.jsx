import { useEffect, useState, useContext, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getCampaigns, getCampaignStats, deleteCampaign, retryCampaign } from '../services/api';
import { ThemeContext } from '../context/ThemeContext';
import { Megaphone, Clock, BarChart3, Trash2, Plus, RotateCw } from 'lucide-react';

const POLL_INTERVAL = 2500;
const COMPLETED_EXTRA_POLLS = 4;

const AnimatedNumber = ({ value }) => {
  const numericTarget = Number.isFinite(parseFloat(value)) ? parseFloat(value) : 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const start = prevRef.current;
    if (start === numericTarget) return;

    const duration = 600;
    const startTime = performance.now();
    let frameId;

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(parseFloat((start + (numericTarget - start) * eased).toFixed(1)));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = numericTarget;
      }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [numericTarget]);

  return <>{display.toFixed(1)}</>;
};

const StatBox = ({ value, label, colorText, colorBg }) => (
  <div className={`${colorBg} rounded-xl p-2.5 text-center`}>
    <p className={`font-bold text-sm ${colorText}`}>
      <AnimatedNumber value={value} />%
    </p>
    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5">{label}</p>
  </div>
);

const PulsingDot = () => (
  <span className="relative flex h-2 w-2 mr-1.5">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
  </span>
);

const CampaignCard = ({ campaign, onCompleted, onDeleted }) => {
  const [stats, setStats] = useState(
    campaign.stats || {
      sent: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      converted: 0,
      failed: 0,
      pending: 0,
      deliveryRate: '0.0',
      openRate: '0.0',
      clickRate: '0.0',
      conversionRate: '0.0',
    }
  );
  const [status, setStatus] = useState(campaign.status);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const pollRef = useRef(null);
  const confirmTimerRef = useRef(null);
  const extraPollsRef = useRef(0);

  const poll = useCallback(async () => {
    try {
      const res = await getCampaignStats(campaign._id);
      setStats(res.data.stats);

      if (res.data.status === 'Completed' && status !== 'Completed') {
        setStatus('Completed');
        extraPollsRef.current = 0;
        if (onCompleted) onCompleted(campaign._id);
      } else if (res.data.status === 'Completed' && status === 'Completed') {
        extraPollsRef.current += 1;
        if (extraPollsRef.current >= COMPLETED_EXTRA_POLLS) {
          clearInterval(pollRef.current);
        }
      }
    } catch {
      // silent poll retry
    }
  }, [campaign._id, status, onCompleted]);

  useEffect(() => {
    const shouldRecoverStats =
      status === 'Completed' &&
      parseFloat(campaign.stats?.deliveryRate || '0') === 0 &&
      (campaign.audienceCount || 0) > 0;

    if (status !== 'Running' && !shouldRecoverStats) return undefined;

    extraPollsRef.current = 0;
    const kickoff = setTimeout(poll, 0);
    pollRef.current = setInterval(poll, POLL_INTERVAL);
    return () => {
      clearTimeout(kickoff);
      clearInterval(pollRef.current);
    };
  }, [status, poll, campaign.stats?.deliveryRate, campaign.audienceCount]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await retryCampaign(campaign._id);
      setStatus('Running');
    } catch {
      // ignore error
    } finally {
      setRetrying(false);
    }
  };

  const handleDeleteClick = () => {
    setConfirmDelete(true);
    confirmTimerRef.current = setTimeout(() => setConfirmDelete(false), 3000);
  };

  const handleDeleteConfirm = async () => {
    clearTimeout(confirmTimerRef.current);
    clearInterval(pollRef.current);
    setDeleting(true);
    try {
      await deleteCampaign(campaign._id);
      if (onDeleted) onDeleted(campaign._id);
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleDeleteCancel = () => {
    clearTimeout(confirmTimerRef.current);
    setConfirmDelete(false);
  };

  useEffect(() => () => clearTimeout(confirmTimerRef.current), []);

  const isRunning = status === 'Running';
  const totalDispatched = stats.sent || 0;
  const audience = campaign.audienceCount || 0;
  const dispatchPct = audience > 0 ? Math.min((totalDispatched / audience) * 100, 100) : 0;

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col card-hover transition-opacity duration-300 ${
        deleting ? 'opacity-40 pointer-events-none' : ''
      }`}
    >
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex-1">
        <div className="flex justify-between items-center mb-4">
          {isRunning ? (
            <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300">
              <PulsingDot />
              Running
            </span>
          ) : (
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                status === 'Completed'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {status}
            </span>
          )}
          <span className="flex items-center text-xs font-medium text-slate-400 dark:text-slate-500">
            <Clock size={13} className="mr-1" />
            {new Date(campaign.createdAt).toLocaleDateString()}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 line-clamp-1">
          {campaign.name}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-4 min-h-[2.5rem]">
          {campaign.subjectLine}
        </p>

        {isRunning && (
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1.5 text-slate-500 dark:text-slate-400">
              <span>Dispatching</span>
              <span className="font-medium">
                {totalDispatched} / {audience}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-indigo-600 dark:bg-indigo-400 h-1.5 rounded-full transition-all duration-700"
                style={{ width: `${dispatchPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 text-xs">
          <StatBox
            value={stats.deliveryRate}
            label="Delivered"
            colorText="text-emerald-600 dark:text-emerald-400"
            colorBg="bg-emerald-50 dark:bg-emerald-500/10"
          />
          <StatBox
            value={stats.openRate}
            label="Opened"
            colorText="text-indigo-600 dark:text-indigo-400"
            colorBg="bg-indigo-50 dark:bg-indigo-500/10"
          />
          <StatBox
            value={stats.clickRate}
            label="Clicked"
            colorText="text-violet-600 dark:text-violet-400"
            colorBg="bg-violet-50 dark:bg-violet-500/10"
          />
          <StatBox
            value={stats.conversionRate}
            label="Orders"
            colorText="text-cyan-600 dark:text-cyan-400"
            colorBg="bg-cyan-50 dark:bg-cyan-500/10"
          />
        </div>

        {(isRunning || stats.pending > 0) && (
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {stats.pending > 0
                ? `${stats.pending} pending · ${stats.delivered} delivered · ${stats.failed} failed`
                : totalDispatched > 0
                ? 'All dispatched — awaiting receipts…'
                : 'Sending…'}
            </span>
            {stats.pending > 0 && (
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
              >
                <RotateCw size={12} className={retrying ? 'animate-spin' : ''} />
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-slate-50/80 dark:bg-slate-800/50 px-5 py-3 flex justify-between items-center text-xs sm:text-sm">
        <div className="flex items-center font-medium text-slate-700 dark:text-slate-200">
          <Megaphone size={15} className="mr-2 text-indigo-600 dark:text-indigo-400" />
          {campaign.channel}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center font-medium text-slate-600 dark:text-slate-300">
            <BarChart3 size={15} className="mr-1.5 text-slate-400" />
            {(stats.sent || campaign.audienceCount || 0).toLocaleString()} sent
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={handleDeleteClick}
              title="Delete campaign"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 size={15} />
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">Delete?</span>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-2 py-1 text-xs font-semibold rounded-md bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={handleDeleteCancel}
                className="px-2 py-1 text-xs font-semibold rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CampaignHistory = () => {
  const { liveUpdates } = useContext(ThemeContext);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getCampaigns();
        if (!cancelled) {
          setCampaigns(res.data);
          setError('');
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load campaigns. Is the server running?');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!liveUpdates || liveUpdates.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await getCampaigns();
        if (!cancelled) setCampaigns(res.data);
      } catch {
        // silent refresh
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [liveUpdates]);

  const handleCompleted = useCallback((id) => {
    setCampaigns((prev) => prev.map((c) => (c._id === id ? { ...c, status: 'Completed' } : c)));
  }, []);

  const handleDeleted = useCallback((id) => {
    setCampaigns((prev) => prev.filter((c) => c._id !== id));
  }, []);

  const visibleCampaigns = campaigns.filter((c) =>
    statusFilter === 'All' ? true : c.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Campaign History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track live dispatch progress and engagement metrics across broadcasts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {['All', 'Running', 'Completed'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-sm transition-colors"
          >
            <Plus size={16} /> New Campaign
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-14 text-slate-500 dark:text-slate-400">
            Loading campaigns…
          </div>
        ) : error ? (
          <div className="col-span-full text-center py-14 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400">
            {error}
          </div>
        ) : visibleCampaigns.length === 0 ? (
          <div className="col-span-full text-center py-14 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400">
            No {statusFilter === 'All' ? '' : `${statusFilter.toLowerCase()} `}campaigns found. Go create one!
          </div>
        ) : (
          visibleCampaigns.map((c) => (
            <CampaignCard
              key={c._id}
              campaign={c}
              onCompleted={handleCompleted}
              onDeleted={handleDeleted}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default CampaignHistory;
