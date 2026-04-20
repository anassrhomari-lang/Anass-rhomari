import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ChevronRight, CheckCircle2 } from 'lucide-react';

interface TriageScreenProps {
  onComplete: (level: string) => void;
  onBack: () => void;
  labels: any;
}

const TriageScreen: React.FC<TriageScreenProps> = ({ onComplete, onBack, labels }) => {
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);

  const triageLevels = [
    { id: '1', color: 'bg-clinical-red', label: 'Niveau 1: Urgence Vitale', desc: 'Réanimation immédiate requise.' },
    { id: '2', color: 'bg-clinical-amber', label: 'Niveau 2: Très Urgent', desc: 'Risque de détérioration rapide.' },
    { id: '3', color: 'bg-clinical-teal', label: 'Niveau 3: Urgent', desc: 'État stable mais nécessite des soins.' },
    { id: '4', color: 'bg-clinical-blue', label: 'Niveau 4: Moins Urgent', desc: 'Soins différés possibles.' },
    { id: '5', color: 'bg-slate-500', label: 'Niveau 5: Non Urgent', desc: 'Consultation simple.' },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-clinical-bg flex items-center justify-center p-4 md:p-8">
      <div className="scanline-overlay"></div>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
        className="bg-black/40 border border-white/10 max-w-2xl w-full p-8 md:p-12 relative overflow-hidden backdrop-blur-xl rounded-3xl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-clinical-red via-clinical-amber to-clinical-teal"></div>
        
        <div className="text-center mb-10">
          <div className="text-[10px] text-clinical-teal font-mono uppercase tracking-[0.6em] mb-4 font-black">PHASE 03: TRIAGE CLINIQUE</div>
          <h2 className="text-4xl font-black text-white font-display uppercase tracking-tighter shadow-sm">Évaluation de Gravité</h2>
          <p className="text-slate-500 text-xs mt-3 font-mono font-medium max-w-sm mx-auto opacity-70">Analysez l'état physiologique et catégorisez le patient selon les priorités médicales.</p>
        </div>

        <div className="grid grid-cols-1 gap-3 mb-12">
          {triageLevels.map((level) => (
            <button
              key={level.id}
              onClick={() => setSelectedLevel(level.id)}
              className={`group w-full p-5 flex items-center gap-6 border transition-all duration-300 rounded-[1.25rem] relative overflow-hidden ${
                selectedLevel === level.id 
                ? 'bg-white/10 border-white/40 shadow-2xl scale-[1.02]' 
                : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.08]'
              }`}
            >
              {selectedLevel === level.id && (
                <motion.div 
                  layoutId="active-triage"
                  className="absolute inset-0 bg-gradient-to-r from-white/[0.05] to-transparent pointer-events-none"
                />
              )}
              <div className={`w-3 h-3 rounded-full shrink-0 transition-all duration-500 ${level.color} ${selectedLevel === level.id ? 'scale-150 shadow-[0_0_15px_currentColor]' : 'opacity-40 group-hover:opacity-100'}`}></div>
              <div className="text-left flex-1">
                <div className={`text-xs font-black uppercase tracking-widest transition-colors ${selectedLevel === level.id ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`}>{level.label}</div>
                <div className="text-[10px] text-slate-600 font-mono mt-1 font-medium">{level.desc}</div>
              </div>
              {selectedLevel === level.id && (
                <motion.div initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
                    <CheckCircle2 size={24} className="text-clinical-teal drop-shadow-[0_0_10px_rgba(45,212,191,0.5)]" />
                </motion.div>
              )}
            </button>
          ))}
        </div>

        <div className="flex gap-4">
          <button
            onClick={onBack}
            className="flex-1 py-5 bg-white/5 text-slate-400 font-black font-display uppercase tracking-[0.2em] rounded-2xl hover:bg-white/10 transition-all border border-white/5"
          >
            Retour
          </button>
          <button
            disabled={!selectedLevel}
            onClick={() => onComplete(selectedLevel!)}
            className="flex-[2] py-5 bg-clinical-teal text-black font-black font-display uppercase tracking-[0.2em] rounded-2xl hover:bg-white transition-all flex items-center justify-center gap-3 disabled:opacity-30 disabled:cursor-not-allowed shadow-lg shadow-clinical-teal/20"
          >
            Valider le Triage <ChevronRight size={18} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default TriageScreen;
