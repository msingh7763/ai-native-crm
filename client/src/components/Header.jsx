import { useContext, useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Search, Moon, Sun, Menu, Radio, Trash2 } from 'lucide-react';
import { ThemeContext } from '../context/ThemeContext';

const Header = ({ onMenuClick }) => {
  const { darkMode, setDarkMode, liveUpdates, sseConnected, clearLiveUpdates } = useContext(ThemeContext);
  const [query, setQuery] = useState('');
  const [showAlerts, setShowAlerts] = useState(false);
  const alertRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (alertRef.current && !alertRef.current.contains(e.target)) {
        setShowAlerts(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/customers?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20 transition-colors duration-200">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-slate-100/80 dark:bg-slate-800/80 focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-indigo-500/30 focus-within:border-indigo-500/50 rounded-xl px-3.5 py-2 w-full max-w-sm border border-slate-200/80 dark:border-slate-700/80 transition-all"
        >
          <Search size={16} className="text-slate-400 mr-2.5 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers by name or email..."
            className="bg-transparent border-none outline-none text-sm w-full text-slate-900 dark:text-slate-100 placeholder-slate-400"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 ml-3">
        <div
          title={sseConnected ? 'Connected to live delivery stream' : 'Live stream reconnecting'}
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            sseConnected
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
          }`}
        >
          <Radio size={12} className={sseConnected ? 'animate-pulse' : ''} />
          <span>{sseConnected ? 'Live' : 'Offline'}</span>
        </div>

        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative" ref={alertRef}>
          <button
            type="button"
            onClick={() => setShowAlerts((prev) => !prev)}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Live notifications"
          >
            <Bell size={18} />
            {liveUpdates.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-600 dark:bg-indigo-400 rounded-full ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Live Activity
                </span>
                {liveUpdates.length > 0 && (
                  <button
                    type="button"
                    onClick={clearLiveUpdates}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 size={12} /> Clear
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {liveUpdates.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No live delivery events yet. Launch a campaign to see real-time updates.
                  </div>
                ) : (
                  liveUpdates.map((item, idx) => (
                    <div key={item._id || idx} className="px-4 py-2.5 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {item.channel ? `${item.channel} delivery` : 'Campaign update'}
                        </p>
                        <p className="text-slate-400 dark:text-slate-500">
                          {item.receivedAt ? new Date(item.receivedAt).toLocaleTimeString() : 'Just now'}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                        {item.status || 'Updated'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div
          title="Workspace Admin"
          className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-800"
        >
          XA
        </div>
      </div>
    </header>
  );
};

export default Header;
