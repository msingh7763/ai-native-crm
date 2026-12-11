import { useEffect, useState, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getAnalytics, generateDemoData } from '../services/api';
import { ThemeContext } from '../context/ThemeContext';
import Toast from '../components/Toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Users,
  Megaphone,
  MailOpen,
  MousePointerClick,
  Database,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';

const StatCard = ({ title, value, icon: Icon, iconBg, iconColor, subtitle }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/80 dark:border-slate-800 card-hover">
    <div className="flex justify-between items-start gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
          {value}
        </h3>
        {subtitle && (
          <p className="text-xs mt-2.5 text-emerald-600 dark:text-emerald-400 font-medium">
            {subtitle}
          </p>
        )}
      </div>
      <div className={`p-3 rounded-xl shrink-0 ${iconBg}`}>
        <Icon size={22} className={iconColor} />
      </div>
    </div>
  </div>
);

const FUNNEL_COLORS = ['#4f46e5', '#6366f1', '#8b5cf6', '#06b6d4'];

const Dashboard = () => {
  const { liveUpdates, darkMode } = useContext(ThemeContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState('');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadAnalytics = useCallback(async () => {
    const { data } = await getAnalytics();
    return data;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadAnalytics();
        if (!cancelled) {
          setStats(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Unable to reach analytics server.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAnalytics]);

  useEffect(() => {
    if (liveUpdates.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await loadAnalytics();
        if (!cancelled) setStats(data);
      } catch {
        // silent refresh on SSE update
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [liveUpdates, loadAnalytics]);

  const handleGenerateData = async () => {
    setGenerating(true);
    try {
      await generateDemoData();
      const data = await loadAnalytics();
      setStats(data);
      setError('');
      showToast('500 customers & 2,000 orders generated!', 'success');
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Request timed out. Make sure the server is running.'
          : err.response?.data?.message || 'Error generating demo data.';
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          ))}
        </div>
        <div className="h-80 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
      </div>
    );
  }

  const totalMessages = stats?.totalMessages || 0;
  const deliveredCount = stats?.delivered ?? (Math.round(((Number(stats?.deliveryRate) || 0) / 100) * totalMessages) || 0);
  const openedCount = stats?.opened ?? (Math.round(((Number(stats?.openRate) || 0) / 100) * totalMessages) || 0);
  const clickedCount = stats?.clicked ?? (Math.round(((Number(stats?.clickRate) || 0) / 100) * totalMessages) || 0);

  const chartData = [
    { name: 'Sent', value: totalMessages },
    { name: 'Delivered', value: deliveredCount },
    { name: 'Opened', value: openedCount },
    { name: 'Clicked', value: clickedCount },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time overview of your audience, campaigns, and delivery funnel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400" />
            New AI Campaign
          </Link>
          <button
            type="button"
            onClick={handleGenerateData}
            disabled={generating}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-medium shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 text-sm cursor-pointer"
          >
            <Database size={16} />
            {generating ? 'Generating…' : 'Generate Demo Data'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
          <AlertTriangle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Customers"
          value={(stats?.totalCustomers || 0).toLocaleString()}
          icon={Users}
          iconBg="bg-indigo-50 dark:bg-indigo-500/15"
          iconColor="text-indigo-600 dark:text-indigo-400"
          subtitle="Active CRM audience"
        />
        <StatCard
          title="Campaigns Sent"
          value={(stats?.totalCampaigns || 0).toLocaleString()}
          icon={Megaphone}
          iconBg="bg-violet-50 dark:bg-violet-500/15"
          iconColor="text-violet-600 dark:text-violet-400"
          subtitle={`${totalMessages.toLocaleString()} total messages`}
        />
        <StatCard
          title="Avg Open Rate"
          value={`${stats?.openRate || 0}%`}
          icon={MailOpen}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-600 dark:text-emerald-400"
          subtitle={`${openedCount.toLocaleString()} opened`}
        />
        <StatCard
          title="Click-Through Rate"
          value={`${stats?.clickRate || 0}%`}
          icon={MousePointerClick}
          iconBg="bg-cyan-50 dark:bg-cyan-500/15"
          iconColor="text-cyan-600 dark:text-cyan-400"
          subtitle={`${clickedCount.toLocaleString()} clicked`}
        />
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Engagement Funnel
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Message progression from dispatch to click
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Delivery: {stats?.deliveryRate || 0}%
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: darkMode ? '#94a3b8' : '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: darkMode ? '#94a3b8' : '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: darkMode ? 'rgba(99,102,241,0.08)' : 'rgba(79,70,229,0.05)' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                    color: darkMode ? '#f1f5f9' : '#0f172a',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={48}>
                  {chartData.map((entry, index) => (
                    <Cell key={entry.name} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Summary & Quick Actions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Delivery Health
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aggregate breakdown across all campaigns
            </p>

            <div className="mt-5 space-y-3.5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" />
                  Delivered
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {deliveredCount.toLocaleString()} ({stats?.deliveryRate || 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <MailOpen size={16} className="text-indigo-500" />
                  Opened / Read
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {openedCount.toLocaleString()} ({stats?.openRate || 0}%)
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <AlertTriangle size={16} className="text-rose-500" />
                  Failed
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {(stats?.failed || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <p className="text-sm font-semibold">Build a Smart Audience</p>
            <p className="text-xs text-indigo-100 mt-1">
              Use natural language AI to segment customers and launch targeted campaigns in seconds.
            </p>
            <Link
              to="/segments"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-indigo-700 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              Open Audience Builder <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
