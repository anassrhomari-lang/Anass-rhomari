
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, ClipboardList, Save, Info, Activity, History, Shield, Send } from 'lucide-react';
import { IsbarData } from '../types';

interface BlocNotesModalProps {
  onClose: () => void;
  onSave: (data: IsbarData) => void;
  currentData: IsbarData;
  labels: any;
}

const BlocNotesModal: React.FC<BlocNotesModalProps> = ({ onClose, onSave, currentData, labels }) => {
  const [data, setData] = useState<IsbarData>(currentData);

  const handleFieldChange = (field: keyof IsbarData, value: string) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(data);
    onClose();
  };

  const sections = [
    { id: 'identity', label: 'I — Identité', icon: Info, placeholder: 'Nom, âge, service, numéro de chambre...' },
    { id: 'situation', label: 'S — Situation', icon: Activity, placeholder: 'Motif d\'appel, problème actuel...' },
    { id: 'background', label: 'B — Background', icon: History, placeholder: 'Antécédents pertinents, traitements en cours...' },
    { id: 'assessment', label: 'A — Assessment', icon: Shield, placeholder: 'Constantes, évaluation clinique, impression...' },
    { id: 'recommendation', label: 'R — Recommandation', icon: ClipboardList, placeholder: 'Ce que vous attendez du médecin, propositions...' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-clinical-bg border border-white/10 w-full max-w-2xl max-h-[90vh] p-8 relative shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-lg flex flex-col"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-clinical-teal rounded-t-lg"></div>
        
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-600 hover:text-white transition-colors">
          <X size={24} />
        </button>

        <div className="flex items-center gap-4 mb-6 shrink-0">
          <div className="p-4 bg-clinical-teal/10 border border-clinical-teal/20 rounded-lg">
            <ClipboardList size={32} className="text-clinical-teal" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white font-display uppercase tracking-tight">Transmission ISBAR</h2>
            <div className="text-[10px] text-clinical-teal/70 font-mono mt-1 tracking-widest uppercase">Synchronisé avec le Dossier de Soins</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-6 custom-scrollbar">
          {sections.map((section) => (
            <div key={section.id}>
              <label className="flex items-center gap-2 text-[10px] font-black text-clinical-teal mb-3 font-mono uppercase tracking-[0.2em] opacity-80">
                <section.icon size={12} />
                {section.label}
              </label>
              <textarea
                value={data[section.id as keyof IsbarData]}
                onChange={(e) => handleFieldChange(section.id as keyof IsbarData, e.target.value)}
                className="w-full h-24 bg-black/40 border border-white/5 p-4 rounded-lg text-slate-200 text-xs font-mono focus:border-clinical-teal/50 outline-none resize-none placeholder-slate-800 transition-all"
                placeholder={section.placeholder}
              />
            </div>
          ))}

          <div className="bg-white/5 p-4 text-[10px] text-slate-500 border border-white/5 italic font-mono leading-relaxed rounded-lg">
            Note : Cette transmission est structurée selon la méthode ISBAR. Vos modifications sont automatiquement synchronisées avec le dossier de soins clinique.
          </div>
        </div>

        <div className="pt-6 shrink-0">
          <button
            onClick={handleSave}
            className="w-full bg-clinical-teal text-black font-black py-4 uppercase tracking-[0.2em] font-display rounded-lg transition-all flex items-center justify-center gap-3 text-[11px] hover:bg-white shadow-lg shadow-clinical-teal/20"
          >
            <Save size={18} /> Enregistrer & Synchroniser
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BlocNotesModal;
