import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Brain, ChevronRight, Lightbulb, Zap, GraduationCap } from 'lucide-react';

interface ReflectionScreenProps {
  onComplete: () => void;
  onBack: () => void;
  labels: any;
}

const ReflectionScreen: React.FC<ReflectionScreenProps> = ({ onComplete, onBack, labels }) => {
  const [reflection, setReflection] = useState('');

  return (
    <div className="fixed inset-0 z-[100] bg-clinical-bg flex items-center justify-center p-4 md:p-8">
      <div className="scanline-overlay"></div>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.3 } }}
        className="bg-black/40 border border-white/10 max-w-3xl w-full p-8 md:p-12 relative overflow-hidden backdrop-blur-xl rounded-3xl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-clinical-teal"></div>
        
        <div className="flex items-center gap-6 mb-10">
          <div className="p-5 bg-clinical-teal/10 border border-clinical-teal/20 rounded-2xl shadow-[0_0_20px_rgba(45,212,191,0.1)]">
            <Brain size={32} className="text-clinical-teal" />
          </div>
          <div>
            <div className="text-[10px] text-clinical-teal font-mono uppercase tracking-[0.4em] mb-1 font-black">Phase 05: Auto-Réflexion</div>
            <h2 className="text-4xl font-black text-white font-display uppercase tracking-tighter">Analyse Cognitive</h2>
          </div>
        </div>

        <div className="space-y-8 mb-10">
          <div className="space-y-4">
            <label className="block text-base font-display font-medium text-slate-200 leading-snug">
              Qu'est-ce qui a bien fonctionné et que feriez-vous différemment si vous deviez recommencer cette situation ?
            </label>
            <div className="relative group">
                <textarea
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  className="w-full h-40 bg-black/60 border border-white/10 p-6 rounded-[2rem] text-slate-200 text-base font-sans focus:border-clinical-teal/50 outline-none resize-none placeholder-slate-700 transition-all shadow-inner group-hover:border-white/20"
                  placeholder="Décrivez votre analyse ici... (ex : J'ai oublié de vérifier la glycémie au début...)"
                />
                <div className="absolute top-4 right-4 opacity-10 group-focus-within:opacity-30 transition-opacity">
                    <Lightbulb size={24} className="text-clinical-teal" />
                </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 bg-white/[0.03] rounded-3xl border border-white/[0.05] space-y-3 hover:bg-white/[0.05] transition-colors">
               <div className="flex items-center gap-3 text-clinical-teal text-[10px] font-black uppercase tracking-[.25em]">
                  <Zap size={14} className="animate-pulse" /> Apprentissage
               </div>
               <p className="text-[11px] text-slate-500 leading-relaxed font-mono">Identifiez une erreur technique ou non-technique commise durant la simulation.</p>
            </div>
            <div className="p-6 bg-white/[0.03] rounded-3xl border border-white/[0.05] space-y-3 hover:bg-white/[0.05] transition-colors">
               <div className="flex items-center gap-3 text-clinical-blue text-[10px] font-black uppercase tracking-[.25em]">
                  <GraduationCap size={14} /> Transfert
               </div>
               <p className="text-[11px] text-slate-500 leading-relaxed font-mono">Comment cet apprentissage sera-t-il utile dans votre pratique réelle ?</p>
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
            className="flex-1 py-5 bg-clinical-teal text-black font-black font-display uppercase tracking-[0.2em] rounded-2xl hover:bg-white transition-all flex items-center justify-center gap-3 shadow-xl shadow-clinical-teal/20 text-xs"
          >
            Générer le Rapport <ChevronRight size={18} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default ReflectionScreen;
