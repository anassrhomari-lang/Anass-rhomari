
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, AlertCircle, Key, RefreshCw } from 'lucide-react';

interface ErrorModalProps {
  apiError: { title: string; message: string; isQuota?: boolean };
  onDismiss: () => void;
}

const ErrorModal: React.FC<ErrorModalProps> = ({ apiError, onDismiss }) => {
  const [tempApiKey, setTempApiKey] = useState('');

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-[60] flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass-panel w-full max-w-lg p-8 border-l-4 border-l-red-500 relative animate-pulse-slow"
      >
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 text-slate-500 hover:text-white"
        >
          <X size={24} />
        </button>

        <div className="flex items-center gap-4 mb-6">
          <div className="bg-red-950/50 p-3 rounded-full border border-red-500/30">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-mono uppercase tracking-widest">{apiError.title}</h2>
            <div className="text-xs text-red-400 font-mono mt-1">SYSTEM HALTED</div>
          </div>
        </div>

        <p className="text-slate-300 mb-8 font-mono leading-relaxed border-l-2 border-slate-700 pl-4 py-2 bg-slate-900/50">
          {apiError.message}
        </p>

        {/* QUOTA RECOVERY INPUT */}
        {apiError.isQuota && (
          <div className="mb-8 p-4 bg-slate-800/50 border border-slate-700">
            <div className="flex items-center gap-2 mb-2 text-teal-400">
              <Key size={14} />
              <label className="text-xs font-bold uppercase tracking-wider">Emergency API Key Override</label>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              If the default system key is exhausted, enter your personal Google Gemini API key to continue simulation.
            </p>
            <input
              type="password"
              value={tempApiKey}
              onChange={(e) => setTempApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-black border border-slate-600 p-2 text-white text-xs font-mono mb-2 focus:border-teal-500 outline-none"
            />
            <button
              onClick={() => {
                if (tempApiKey.trim()) {
                  localStorage.setItem('sov_api_key', tempApiKey.trim());
                  window.location.reload();
                }
              }}
              disabled={!tempApiKey.trim()}
              className="w-full bg-teal-900/50 text-teal-400 border border-teal-500/50 py-2 text-xs font-bold uppercase hover:bg-teal-900 transition-colors disabled:opacity-50"
            >
              Save Key & Reboot System
            </button>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={onDismiss}
            className="px-6 py-3 text-xs font-bold uppercase tracking-widest bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 transition-all"
          >
            Dismiss
          </button>
          {apiError.isQuota && (
            <button
              onClick={onDismiss}
              className="px-6 py-3 text-xs font-bold uppercase tracking-widest bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-500 transition-all flex items-center gap-2"
            >
              <RefreshCw size={14} /> Retry Now
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ErrorModal;
