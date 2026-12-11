import { motion } from 'framer-motion';
import { CheckCircle, AlertCircle, X } from 'lucide-react';

const Toast = ({ message, type = 'success', onClose }) => (
  <motion.div
    initial={{ opacity: 0, y: 24, scale: 0.96 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 24, scale: 0.96 }}
    className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3.5 rounded-xl shadow-xl text-sm font-medium text-white border ${
      type === 'success'
        ? 'bg-emerald-600 border-emerald-500/40'
        : 'bg-rose-600 border-rose-500/40'
    }`}
  >
    {type === 'success' ? <CheckCircle size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
    <span>{message}</span>
    <button
      type="button"
      onClick={onClose}
      aria-label="Close notification"
      className="ml-1 p-1 rounded-lg hover:bg-white/15 transition-colors"
    >
      <X size={14} />
    </button>
  </motion.div>
);

export default Toast;
