import { useEffect, useState, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getAnalytics, getCampaigns, getCustomers, generateDemoData } from '../services/api';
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
  RefreshCw,
  MapPin,
  Activity,
  IndianRupee,
  Clock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FUNNEL_COLORS = ['#4f46e5', '#6366f1', '#8b5cf6', '#06b6d4'];

const StatCard = ({ title, value, icon: Icon, iconBg, iconColor, subtitle, progress, accentBar }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800 card-hover flex flex-col justify-between"
  >
    <div className="flex justify-between items-start gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {title}
        </p>
        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2 tracking-tight">
          {value}
        </h3>
      </div>
      <div className={`p-3 rounded-xl shrink-0 ${iconBg}`}>
        <Icon size={20} className={iconColor} />
      </div>
    </div>

    <div className="mt-4 space-y-2">
      {typeof progress === 'number' && (
        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${accentBar}`}
            style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
          />
        </div>
      )}
      {subtitle && (
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {subtitle}
        </p>
      )}
    </div>
  </motion.div>
);

const CustomFunnelTooltip = ({ active, payload, label, darkMode, totalSent }) => {
  if (!active || !payload?.length) return null;
  const val = payload[0].value || 0;
  const pct = totalSent > 0 ? ((val / totalSent) * 100).toFixed(1) : '0.0';
  return (
    <div
      className={`rounded-xl px-3.5 py-2.5 shadow-xl border text-xs ${
        darkMode
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <p className="font-semibold mb-1">{label}</p>
      <p className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">
        {val.toLocaleString()} messages
      </p>
      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{pct}% of dispatched</p>
    </div>
  );
};

const Dashboard = () => {
  const { liveUpdates, darkMode, sseConnected } = useContext(ThemeContext);
  const [stats, setStats] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState('');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    const [analyticsRes, campaignsRes, customersRes] = await Promise.allSettled([
      getAnalytics(),
      getCampaigns(),
      getCustomers(),
    ]);

    if (analyticsRes.status === 'fulfilled') {
      setStats(analyticsRes.value.data);
      setError('');
    } else {
      throw analyticsRes.reason;
    }

    if (campaignsRes.status === 'fulfilled') {
      setCampaigns(Array.isArray(campaignsRes.value.data) ? campaignsRes.value.data : []);
    }
    if (customersRes.status === 'fulfilled') {
      setCustomers(Array.isArray(customersRes.value.data) ? customersRes.value.data : []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [analyticsRes, campaignsRes, customersRes] = await Promise.allSettled([
          getAnalytics(),
          getCampaigns(),
          getCustomers(),
        ]);

        if (cancelled) return;

        if (analyticsRes.status === 'fulfilled') {
          setStats(analyticsRes.value.data);
          setError('');
        } else {
          setError(
            analyticsRes.reason?.response?.data?.message || 'Unable to reach analytics server.'
          );
        }

        if (campaignsRes.status === 'fulfilled') {
          setCampaigns(Array.isArray(campaignsRes.value.data) ? campaignsRes.value.data : []);
        }
        if (customersRes.status === 'fulfilled') {
          setCustomers(Array.isArray(customersRes.value.data) ? customersRes.value.data : []);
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
    if (liveUpdates.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const [analyticsRes, campaignsRes] = await Promise.allSettled([
          getAnalytics(),
          getCampaigns(),
        ]);
        if (cancelled) return;
        if (analyticsRes.status === 'fulfilled') setStats(analyticsRes.value.data);
        if (campaignsRes.status === 'fulfilled') {
          setCampaigns(Array.isArray(campaignsRes.value.data) ? campaignsRes.value.data : []);
        }
      } catch {
        // silent SSE refresh
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [liveUpdates]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchDashboardData();
      showToast('Dashboard refreshed', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to refresh data.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleGenerateData = async () => {
    setGenerating(true);
    try {
      await generateDemoData();
      await fetchDashboardData();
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
        <div className="h-14 w-80 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-88 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          <div className="h-88 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  const totalMessages = stats?.totalMessages || 0;
  const deliveryRateNum = Number(stats?.deliveryRate) || 0;
  const openRateNum = Number(stats?.openRate) || 0;
  const clickRateNum = Number(stats?.clickRate) || 0;

  const deliveredCount =
    stats?.delivered ?? (Math.round((deliveryRateNum / 100) * totalMessages) || 0);
  const openedCount = stats?.opened ?? (Math.round((openRateNum / 100) * totalMessages) || 0);
  const clickedCount = stats?.clicked ?? (Math.round((clickRateNum / 100) * totalMessages) || 0);

  const chartData = [
    { name: 'Sent', value: totalMessages },
    { name: 'Delivered', value: deliveredCount },
    { name: 'Opened', value: openedCount },
    { name: 'Clicked', value: clickedCount },
  ];

  // Derived customer insights
  const totalRevenue = customers.reduce((sum, c) => sum + (Number(c.totalSpent) || 0), 0);
  const highSpendersCount = customers.filter((c) => (Number(c.totalSpent) || 0) > 5000).length;
  const cityCounts = customers.reduce((acc, c) => {
    const city = c.city?.trim();
    if (city) acc[city] = (acc[city] || 0) + 1;
    return acc;
  }, {});
  const topCities = Object.entries(cityCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  // Derived campaign insights
  const runningCampaigns = campaigns.filter((c) => c.status === 'Running').length;
  const completedCampaigns = campaigns.filter((c) => c.status === 'Completed').length;
  const recentCampaigns = campaigns.slice(0, 5);

  const funnelStages = [
    { label: 'Sent', count: totalMessages, pct: totalMessages > 0 ? 100 : 0, color: 'bg-indigo-600' },
    { label: 'Delivered', count: deliveredCount, pct: deliveryRateNum, color: 'bg-indigo-500' },
    { label: 'Opened', count: openedCount, pct: openRateNum, color: 'bg-violet-500' },
    { label: 'Clicked', count: clickedCount, pct: clickRateNum, color: 'bg-cyan-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30">
              <Sparkles size={11} /> AI Command Center
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                sseConnected
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sseConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {sseConnected ? 'Realtime sync active' : 'Sync offline'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor audience growth, campaign delivery, and conversion funnel performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh analytics"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Sparkles size={15} className="text-indigo-600 dark:text-indigo-400" />
            New AI Campaign
          </Link>

          <button
            type="button"
            onClick={handleGenerateData}
            disabled={generating}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold shadow-sm shadow-indigo-600/20 transition-all disabled:opacity-50 text-sm cursor-pointer"
          >
            <Database size={15} />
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
          subtitle={
            customers.length > 0
              ? `${highSpendersCount.toLocaleString()} high spenders (>₹5k)`
              : 'Active CRM audience'
          }
          progress={
            customers.length > 0 ? (highSpendersCount / customers.length) * 100 : undefined
          }
          accentBar="bg-indigo-600 dark:bg-indigo-400"
        />

        <StatCard
          title="Campaigns Sent"
          value={(stats?.totalCampaigns || 0).toLocaleString()}
          icon={Megaphone}
          iconBg="bg-violet-50 dark:bg-violet-500/15"
          iconColor="text-violet-600 dark:text-violet-400"
          subtitle={
            campaigns.length > 0
              ? `${runningCampaigns} running · ${completedCampaigns} completed`
              : `${totalMessages.toLocaleString()} total messages`
          }
          progress={deliveryRateNum}
          accentBar="bg-violet-600 dark:bg-violet-400"
        />

        <StatCard
          title="Avg Open Rate"
          value={`${stats?.openRate || 0}%`}
          icon={MailOpen}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-600 dark:text-emerald-400"
          subtitle={`${openedCount.toLocaleString()} of ${totalMessages.toLocaleString()} opened`}
          progress={openRateNum}
          accentBar="bg-emerald-500"
        />

        <StatCard
          title="Click-Through Rate"
          value={`${stats?.clickRate || 0}%`}
          icon={MousePointerClick}
          iconBg="bg-cyan-50 dark:bg-cyan-500/15"
          iconColor="text-cyan-600 dark:text-cyan-400"
          subtitle={`${clickedCount.toLocaleString()} link clicks tracked`}
          progress={clickRateNum}
          accentBar="bg-cyan-500"
        />
      </div>

      {/* Middle Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Engagement Funnel Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Engagement Funnel
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Message progression from dispatch to click across {totalMessages.toLocaleString()} sends
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20">
                Delivery {stats?.deliveryRate || 0}%
              </span>
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/20">
                Failed {(stats?.failed || 0).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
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
                  content={<CustomFunnelTooltip darkMode={darkMode} totalSent={totalMessages} />}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={52}>
                  {chartData.map((entry, index) => (
                    <Cell key={entry.name} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Stage summary pills */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {funnelStages.map((stage) => (
              <div
                key={stage.label}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                    {stage.label}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {stage.pct}%
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {stage.count.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Audience & Revenue Snapshot */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xs border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Audience Snapshot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Revenue &amp; top customer locations
            </p>

            <div className="mt-4 p-4 rounded-xl bg-gradient-to-br from-slate-50 to-indigo-50/60 dark:from-slate-800/80 dark:to-indigo-950/30 border border-slate-200/70 dark:border-slate-700/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Customer LTV
                </span>
                <IndianRupee size={15} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                ₹{totalRevenue.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Avg ₹
                {customers.length > 0
                  ? Math.round(totalRevenue / customers.length).toLocaleString()
                  : 0}{' '}
                per customer
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Top Cities
              </p>
              {topCities.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  No customer city data yet.
                </p>
              ) : (
                topCities.map(([city, count]) => {
                  const share = customers.length > 0 ? Math.round((count / customers.length) * 100) : 0;
                  return (
                    <div key={city} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <MapPin size={12} className="text-indigo-500" />
                          {city}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {count} ({share}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <Link
            to="/customers"
            className="inline-flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
          >
            <span>Explore all customers</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Bottom Row: Recent Campaigns + Live Feed / Quick AI Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Campaigns
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Latest broadcasts and engagement performance
              </p>
            </div>
            <Link
              to="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {recentCampaigns.length === 0 ? (
            <div className="p-10 text-center">
              <Megaphone size={26} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No campaigns launched yet
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Use AI Campaign Builder to launch your first personalized broadcast.
              </p>
              <Link
                to="/campaigns/new"
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                <Sparkles size={14} /> Create Campaign
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-semibold tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Campaign</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Delivered</th>
                    <th className="px-6 py-3 text-right">Opened</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentCampaigns.map((c) => (
                    <tr
                      key={c._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                          {c.name}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={11} />
                          {new Date(c.createdAt).toLocaleDateString()} ·{' '}
                          {(c.audienceCount || 0).toLocaleString()} recipients
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {c.channel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.status === 'Running'
                              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {c.status === 'Completed' && <CheckCircle2 size={12} />}
                          {c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-700 dark:text-slate-200">
                        {c.stats?.deliveryRate ?? '0.0'}%
                      </td>
                      <td className="px-6 py-3.5 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                        {c.stats?.openRate ?? '0.0'}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Feed + AI Segment CTA */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity size={16} className="text-indigo-600 dark:text-indigo-400" />
                Live Delivery Feed
              </h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {liveUpdates.length} events
              </span>
            </div>

            {liveUpdates.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                Waiting for campaign delivery events…
              </p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {liveUpdates.slice(0, 5).map((ev, i) => (
                  <div
                    key={ev._id || i}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                  >
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate">
                      {ev.channel ? `${ev.channel} receipt` : 'Campaign update'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shrink-0">
                      {ev.status || 'Updated'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/20">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white mb-2.5">
              <Sparkles size={11} /> Smart Targeting
            </div>
            <p className="text-base font-bold">Build a Smart Audience</p>
            <p className="text-xs text-indigo-100 mt-1 leading-relaxed">
              Use natural language AI to segment customers and launch targeted campaigns in seconds.
            </p>
            <Link
              to="/segments"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-indigo-700 px-3.5 py-2 rounded-xl hover:bg-indigo-50 transition-colors"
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
