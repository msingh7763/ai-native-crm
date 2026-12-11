import { useContext, useState } from 'react';
import { ThemeContext } from '../context/ThemeContext';
import { motion } from 'framer-motion';
import { Moon, Bell, Database, Check, AlertCircle } from 'lucide-react';
import { clearAnalyticsCache } from '../services/api';

const Settings = () => {
  const { darkMode, setDarkMode } = useContext(ThemeContext);
  const [cacheStatus, setCacheStatus] = useState(null);
  const [deliveryAlerts, setDeliveryAlerts] = useState(() => {
    try {
      return localStorage.getItem('xeno-delivery-alerts') !== 'false';
    } catch {
      return true;
    }
  });
  const [weeklyReport, setWeeklyReport] = useState(() => {
    try {
      return localStorage.getItem('xeno-weekly-report') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleDeliveryAlerts = (checked) => {
    setDeliveryAlerts(checked);
    try {
      localStorage.setItem('xeno-delivery-alerts', String(checked));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleWeeklyReport = (checked) => {
    setWeeklyReport(checked);
    try {
      localStorage.setItem('xeno-weekly-report', String(checked));
    } catch {
      // ignore storage errors
    }
  };

  const handleClearCache = async () => {
    setCacheStatus('loading');
    try {
      await clearAnalyticsCache();
      setCacheStatus('success');
      setTimeout(() => setCacheStatus(null), 3000);
    } catch {
      setCacheStatus('error');
      setTimeout(() => setCacheStatus(null), 3000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure workspace theme, notification preferences, and analytics cache.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        {/* Appearance */}
        <div className="p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Moon size={18} className="text-indigo-600 dark:text-indigo-400" /> Appearance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Switch between crisp light mode and dark mode.
          </p>

          <div className="mt-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Dark Mode</p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Persisted automatically in your browser
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={() => setDarkMode(!darkMode)}
              className={`w-12 h-6 rounded-full flex items-center transition-colors px-1 cursor-pointer ${
                darkMode ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                  darkMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell size={18} className="text-indigo-600 dark:text-indigo-400" /> Notifications
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Control your campaign and analytics alerts.
          </p>

          <div className="mt-5 space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Campaign Delivery Alerts
              </span>
              <input
                type="checkbox"
                checked={deliveryAlerts}
                onChange={(e) => handleToggleDeliveryAlerts(e.target.checked)}
                className="accent-indigo-600 w-4 h-4 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Weekly Analytics Report
              </span>
              <input
                type="checkbox"
                checked={weeklyReport}
                onChange={(e) => handleToggleWeeklyReport(e.target.checked)}
                className="accent-indigo-600 w-4 h-4 rounded cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Data Management */}
        <div className="p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Database size={18} className="text-indigo-600 dark:text-indigo-400" /> Data Management
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Force-refresh cached dashboard metrics from MongoDB.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleClearCache}
              disabled={cacheStatus === 'loading'}
              className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              {cacheStatus === 'loading' ? 'Clearing…' : 'Clear Analytics Cache'}
            </button>
            {cacheStatus === 'success' && (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center text-sm font-medium">
                <Check size={16} className="mr-1.5" /> Cache Cleared!
              </span>
            )}
            {cacheStatus === 'error' && (
              <span className="text-rose-600 dark:text-rose-400 flex items-center text-sm font-medium">
                <AlertCircle size={16} className="mr-1.5" /> Failed to clear cache
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Settings;
