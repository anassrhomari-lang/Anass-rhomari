import React from 'react';
import { motion } from 'motion/react';
import { MessageSquare, ChevronRight, Zap } from 'lucide-react';

interface PreDebriefingScreenProps {
  onComplete: () => void;
  onBack: () => void;
  labels: any;
}

const PreDebriefingScreen: React.FC<PreDebriefingScreenProps> = ({ onComplete, onBack, labels }) => {
  const [selectedFeelings, setSelectedFeelings] = React.useState<string[]>([]);

  const feelings = [
    { id: 'stress', label: 'Stress ressenti', icon: '😰' },
    { id: 'mastery', label: 'Sentiment de maîtrise', icon: '🧠' },
    { id: 'difficulty', label: 'Difficultés rencontrées', icon: '🧩' },
    { id: 'satisfaction', label: 'Satisfaction globale', icon: '⭐' },
    { id: 'fatigue', label: 'Fatigue cognitive', icon: '🔋' },
    { id: 'confidence', label: 'Confiance en soi', icon: '🛡️' },
    { id: 'frustration', label: 'Frustration', icon: '😤' },
    { id: 'surprise', label: 'Effet de surprise', icon: '😲' },
  ];

  const toggleFeeling = (id: string) => {
    setSelectedFeelings(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-[100] bg-clinical-bg flex items-center justify-center p-4 md:p-8">
      <div className="scanline-overlay"></div>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20, transition: { duration: 0.3 } }}
        className="bg-black/80 border border-white/10 max-w-2xl w-full p-8 md:p-12 relative overflow-hidden backdrop-blur-2xl rounded-[2.5rem] shadow-2xl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-clinical-blue to-clinical-teal"></div>
        
        <div className="flex items-center gap-6 mb-10">
          <div className="p-5 bg-clinical-blue/10 border border-clinical-blue/20 rounded-2xl shadow-[0_0_20px_rgba(30,144,255,0.1)]">
            <Zap size={32} className="text-clinical-blue animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] text-clinical-blue font-mono uppercase tracking-[0.4em] mb-1 font-black">Phase 04: Pré-Débriefing</div>
            <h2 className="text-4xl font-black text-white font-display uppercase tracking-tighter">Ressenti Immédiat</h2>
          </div>
        </div>

        <div className="space-y-8 text-slate-300 mb-12">
          <div className="space-y-4">
            <p className="text-lg font-display font-medium leading-tight text-white/90">
                La simulation est terminée. Avant l'analyse technique, exprimez vos ressentis sur cette prise en charge.
            </p>
            <div className="bg-white/5 p-6 border-l-4 border-clinical-blue/50 rounded-r-2xl italic text-slate-400 font-display text-sm">
                "Le pré-débriefing permet de décharger la charge émotionnelle pour favoriser l'apprentissage."
            </div>
          </div>

          <div className="space-y-5">
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-[.3em] font-black">Sélectionnez vos ressentis dominants :</p>
            <div className="grid grid-cols-2 gap-3">
               {feelings.map((f) => (
                 <button
                   key={f.id}
                   onClick={() => toggleFeeling(f.id)}
                   className={`group flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
                     selectedFeelings.includes(f.id) 
                     ? 'bg-clinical-blue border-clinical-blue shadow-[0_0_15px_rgba(30,144,255,0.3)] scale-[1.02]' 
                     : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.07]'
                   }`}
                 >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{f.icon}</span>
                      <span className={`text-[11px] font-black uppercase tracking-wider font-display ${selectedFeelings.includes(f.id) ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                        {f.label}
                      </span>
                    </div>
                    {selectedFeelings.includes(f.id) && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                        <Zap size={14} className="text-white fill-white" />
                      </motion.div>
                    )}
                 </button>
               ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onBack}
            className="px-8 py-5 bg-white/5 text-slate-500 font-black font-display uppercase tracking-[0.2em] rounded-2xl hover:bg-white hover:text-black transition-all border border-white/10 text-xs"
          >
            Retour
          </button>
          <button
            onClick={onComplete}
            className="flex-1 py-5 bg-clinical-blue text-white font-black font-display uppercase tracking-[0.2em] rounded-2xl hover:bg-white hover:text-clinical-blue transition-all flex items-center justify-center gap-3 shadow-xl shadow-clinical-blue/20 text-xs"
          >
            Passer à l'analyse <ChevronRight size={18} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default PreDebriefingScreen;
