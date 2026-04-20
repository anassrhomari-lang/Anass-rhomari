
import React, { useState } from 'react';
import { X, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PainScaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (score: number) => void;
  currentPainScore: number; // The real hidden score (for pedagogical feedback if needed, or just to show the UI)
}

const PainScaleModal: React.FC<PainScaleModalProps> = ({ isOpen, onClose, onConfirm, currentPainScore }) => {
  const [selectedScore, setSelectedScore] = useState<number | null>(null);

  const getScoreColor = (score: number) => {
    if (score === 0) return 'bg-clinical-teal';
    if (score <= 3) return 'bg-clinical-blue';
    if (score <= 6) return 'bg-clinical-amber';
    return 'bg-clinical-red';
  };

  const getScoreLabel = (score: number) => {
    if (score === 0) return "Nulle";
    if (score <= 3) return "Légère";
    if (score <= 6) return "Modérée";
    if (score <= 9) return "Sévère";
    return "Insupportable";
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150] flex items-center justify-center p-4"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-clinical-bg border border-white/10 w-full max-w-lg shadow-2xl overflow-hidden"
          >
          {/* Header */}
          <div className="p-6 border-b border-white/5 flex justify-between items-center bg-black/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-clinical-red/10 border border-clinical-red/20">
                <AlertCircle className="text-clinical-red" size={20} />
              </div>
              <div>
                <h3 className="text-lg font-black font-mono tracking-widest uppercase text-white">Évaluation de la Douleur</h3>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Échelle Visuelle Analogique (EVA)</p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-8">
            <div className="text-center mb-10">
              <p className="text-sm text-slate-400 mb-2 italic">"Sur une échelle de 0 à 10, comment évaluez-vous votre douleur ?"</p>
              <div className="h-1 w-20 bg-clinical-teal mx-auto opacity-30"></div>
            </div>

            <div className="grid grid-cols-11 gap-1 mb-12">
              {[...Array(11)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedScore(i)}
                  className={`group relative flex flex-col items-center gap-2 transition-all duration-300 ${
                    selectedScore === i ? 'scale-110' : 'hover:scale-105'
                  }`}
                >
                  <div className={`w-full aspect-square flex items-center justify-center text-xs font-black font-mono border transition-all ${
                    selectedScore === i 
                      ? `${getScoreColor(i)} text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]` 
                      : 'bg-black/40 text-slate-500 border-white/5 group-hover:border-white/20'
                  }`}>
                    {i}
                  </div>
                  <div className={`w-1 h-1 rounded-full transition-all ${
                    selectedScore === i ? 'bg-white' : 'bg-transparent'
                  }`}></div>
                </button>
              ))}
            </div>

            {selectedScore !== null && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-8 p-4 bg-white/5 border border-white/5"
              >
                <div className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.3em] mb-1">Intensité sélectionnée</div>
                <div className={`text-2xl font-black uppercase tracking-tighter ${
                  selectedScore === 0 ? 'text-clinical-teal' :
                  selectedScore <= 3 ? 'text-clinical-blue' :
                  selectedScore <= 6 ? 'text-clinical-amber' : 'text-clinical-red'
                }`}>
                  {selectedScore}/10 — {getScoreLabel(selectedScore)}
                </div>
              </motion.div>
            )}

            <div className="flex gap-4">
              <button
                onClick={onClose}
                className="flex-1 py-4 border border-white/10 text-slate-400 font-mono text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white/5 transition-all"
              >
                Annuler
              </button>
              <button
                disabled={selectedScore === null}
                onClick={() => selectedScore !== null && onConfirm(selectedScore)}
                className={`flex-1 py-4 font-mono text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all ${
                  selectedScore !== null 
                    ? 'bg-clinical-teal text-black hover:bg-white' 
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Check size={16} /> Confirmer le score
              </button>
            </div>
          </div>

          {/* Footer Info */}
          <div className="p-4 bg-black/40 border-t border-white/5 text-center">
            <p className="text-[9px] text-slate-600 font-mono uppercase tracking-widest">
              L'évaluation doit être systématique et répétée après chaque intervention.
            </p>
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PainScaleModal;
