
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { auth } from '../services/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { X, Lock, Mail, Loader2, Shield, TriangleAlert, UserCheck } from 'lucide-react';
import { Language } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onGuest: () => void;
  labels: any;
  language: Language;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onGuest, labels, language }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onClose(); // Auth state change in App.tsx will handle the rest
    } catch (err: any) {
      console.error(err);
      let errorMessage = labels.error;
      
      // Handle specific Firebase errors
      if (err.code === 'auth/operation-not-allowed') {
         errorMessage = "Setup required: Enable Email/Password Sign-in in Firebase Console.";
      } else if (err.code === 'auth/email-already-in-use') {
         errorMessage = "Email is already registered.";
      } else if (err.code === 'auth/weak-password') {
         errorMessage = "Password is too weak (min 6 chars).";
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
         errorMessage = "Invalid email or password.";
      } else if (err.message) {
         errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isRTL = language === 'ar';

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto" 
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass-panel w-full max-w-md p-8 relative border border-slate-600/50 shadow-[0_0_50px_rgba(0,0,0,0.8)] my-auto"
      >
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-16 h-16 border-l-2 border-t-2 border-teal-500/50 rounded-tl-lg pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-16 h-16 border-r-2 border-b-2 border-teal-500/50 rounded-br-lg pointer-events-none"></div>

        <button onClick={onClose} className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} text-slate-500 hover:text-white transition-colors`}>
          <X size={24} />
        </button>

        <div className="flex flex-col items-center mb-6">
            <div className="bg-slate-800 p-3 rounded-full mb-3 border border-slate-700">
                <Shield className="text-teal-500" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-white font-mono tracking-widest uppercase">{labels.title}</h2>
            <div className="text-[10px] text-teal-500/70 font-mono mt-1">SECURE ACCESS TERMINAL</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 font-mono uppercase tracking-wider">{labels.email}</label>
            <div className="relative group">
              <Mail className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} text-slate-500 group-focus-within:text-teal-400 transition-colors`} size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full bg-slate-900/80 border border-slate-700 rounded-none p-2.5 text-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500/50 focus:outline-none font-mono ${isRTL ? 'pr-10' : 'pl-10'} transition-all`}
                placeholder="USER@SYSTEM.NET"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 font-mono uppercase tracking-wider">{labels.password}</label>
            <div className="relative group">
              <Lock className={`absolute top-3 ${isRTL ? 'right-3' : 'left-3'} text-slate-500 group-focus-within:text-teal-400 transition-colors`} size={18} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full bg-slate-900/80 border border-slate-700 rounded-none p-2.5 text-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500/50 focus:outline-none font-mono ${isRTL ? 'pr-10' : 'pl-10'} transition-all`}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
          </div>

          {error && (
            <div className="text-red-400 text-xs font-mono bg-red-950/30 p-3 border border-red-500/50 flex items-center gap-2">
              <TriangleAlert size={14} />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 uppercase tracking-widest font-mono transition-all flex items-center justify-center gap-2 border border-teal-400 shadow-[0_0_10px_rgba(13,148,136,0.3)] hover:shadow-[0_0_20px_rgba(13,148,136,0.5)]"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : (isLogin ? labels.login : labels.signup)}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
            <div className="h-px bg-slate-700 flex-1"></div>
            <span className="text-slate-600 text-xs font-mono">OR</span>
            <div className="h-px bg-slate-700 flex-1"></div>
        </div>

        <button 
            onClick={onGuest}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white py-2 text-xs font-bold font-mono uppercase tracking-widest border border-slate-600 transition-colors flex items-center justify-center gap-2"
        >
            <UserCheck size={14} /> Continue as Guest
        </button>

        <div className="mt-6 text-center border-t border-slate-700 pt-4">
          <button
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="text-slate-400 hover:text-teal-400 text-xs font-mono transition-colors"
          >
            {isLogin ? labels.switchSignup : labels.switchLogin}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AuthModal;
