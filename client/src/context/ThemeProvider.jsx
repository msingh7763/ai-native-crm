import { useState, useEffect } from 'react';
import { API_URL } from '../services/api';
import { ThemeContext } from './ThemeContext';

export const ThemeProvider = ({ children }) => {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('xeno-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [sseConnected, setSseConnected] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('xeno-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const eventSource = new EventSource(`${API_URL}/webhook/stream`);
    eventSource.onopen = () => setSseConnected(true);
    eventSource.onerror = () => setSseConnected(false);
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLiveUpdates((prev) => [{ ...data, receivedAt: new Date().toISOString() }, ...prev].slice(0, 15));
      } catch {
        // ignore malformed payload
      }
    };
    return () => {
      setSseConnected(false);
      eventSource.close();
    };
  }, []);

  const clearLiveUpdates = () => setLiveUpdates([]);

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        setDarkMode,
        liveUpdates,
        sseConnected,
        clearLiveUpdates,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
