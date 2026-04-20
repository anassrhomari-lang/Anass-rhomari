
import React from 'react';
import { Scan, Activity, FlaskConical, Syringe, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export type LoadingType = 'SCAN' | 'LAB' | 'ECG' | 'PROCEDURE' | 'DEFAULT' | 'REPORT';

interface LoadingOverlayProps {
  type: LoadingType;
  message: string;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ type, message }) => {
  
  // Configuration visuelle selon le type d'action
  const getConfig = () => {
    switch (type) {
      case 'SCAN':
        return {
          icon: <Scan size={64} strokeWidth={1.5} />,
          color: 'text-teal-400',
          borderColor: 'border-teal-500',
          bgGlow: 'shadow-[0_0_50px_rgba(45,212,191,0.2)]',
          subText: 'PRÉPARATION DE LA SALLE DE SCAN...',
          animation: 'animate-pulse'
        };
      case 'ECG':
        return {
          icon: <Activity size={64} strokeWidth={1.5} />,
          color: 'text-green-400',
          borderColor: 'border-green-500',
          bgGlow: 'shadow-[0_0_50px_rgba(74,222,128,0.2)]',
          subText: 'CALIBRATION DU MONITEUR...',
          animation: 'animate-bounce'
        };
      case 'LAB':
        return {
          icon: <FlaskConical size={64} strokeWidth={1.5} />,
          color: 'text-purple-400',
          borderColor: 'border-purple-500',
          bgGlow: 'shadow-[0_0_50px_rgba(192,132,252,0.2)]',
          subText: 'PRÉPARATION DES TUBES DE PRÉLÈVEMENT...',
          animation: 'animate-pulse'
        };
      case 'PROCEDURE':
        return {
          icon: <Syringe size={64} strokeWidth={1.5} />,
          color: 'text-red-400',
          borderColor: 'border-red-500',
          bgGlow: 'shadow-[0_0_50px_rgba(248,113,113,0.2)]',
          subText: 'PRÉPARATION DU MATÉRIEL STÉRILE...',
          animation: 'animate-pulse'
        };
      case 'REPORT':
        return {
          icon: <Loader2 size={64} strokeWidth={1.5} className="animate-spin" />,
          color: 'text-clinical-teal',
          borderColor: 'border-clinical-teal',
          bgGlow: 'shadow-[0_0_50px_rgba(0,245,212,0.2)]',
          subText: 'ANALYSE DES COMPÉTENCES...',
          animation: ''
        };
      default:
        return {
          icon: <Loader2 size={64} strokeWidth={1.5} className="animate-spin" />,
          color: 'text-slate-300',
          borderColor: 'border-slate-500',
          bgGlow: 'shadow-[0_0_50px_rgba(255,255,255,0.1)]',
          subText: 'TRAITEMENT DE LA REQUÊTE...',
          animation: ''
        };
    }
  };

  const config = getConfig();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-[100] bg-clinical-bg/95 backdrop-blur-xl flex items-center justify-center cursor-wait"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col items-center justify-center relative w-full max-w-md p-8"
      >
        
        {/* Animated Background Grid */}
        <div className="absolute inset-0 pointer-events-none opacity-10" 
             style={{ 
                 backgroundImage: `linear-gradient(${config.borderColor.replace('border-', '')} 1px, transparent 1px), linear-gradient(90deg, ${config.borderColor.replace('border-', '')} 1px, transparent 1px)`,
                 backgroundSize: '30px 30px',
                 maskImage: 'radial-gradient(circle, black 30%, transparent 70%)'
             }}>
        </div>

        {/* Central Icon Container */}
        <div className={`relative p-10 rounded-2xl border border-white/10 bg-black/40 ${config.bgGlow} mb-10 overflow-hidden group backdrop-blur-md`}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent"></div>
            
            {/* Scanline effect specifically for SCAN type */}
            {type === 'SCAN' && (
                <div className="absolute top-0 left-0 w-full h-1 bg-teal-400/50 shadow-[0_0_10px_teal] animate-scan z-10"></div>
            )}
            
            <div className={`relative z-20 ${config.color} ${type !== 'DEFAULT' && type !== 'REPORT' ? config.animation : ''}`}>
                {config.icon}
            </div>
        </div>

        {/* Text Content */}
        <div className="text-center space-y-3 relative z-20">
            <h2 className={`text-xl font-black font-display uppercase tracking-[0.3em] ${config.color} text-glow`}>
                {message}
            </h2>
            <div className="flex items-center justify-center gap-3 text-[10px] font-mono text-slate-500 uppercase tracking-[0.4em] animate-pulse">
                <div className="w-1 h-1 rounded-full bg-current"></div>
                {config.subText}
            </div>
        </div>

        {/* Progress Bar (Fake) */}
        <div className="w-64 h-1 bg-slate-800 rounded-full mt-8 overflow-hidden relative">
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className={`absolute top-0 left-0 h-full w-full bg-gradient-to-r from-transparent via-${config.color.replace('text-', '')} to-transparent`}
            ></motion.div>
            <motion.div 
              animate={{ width: ["10%", "60%", "10%"] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className={`h-full bg-${config.color.replace('text-', '')} opacity-50`}
            ></motion.div>
        </div>

      </motion.div>
    </motion.div>
  );
};

export default LoadingOverlay;
