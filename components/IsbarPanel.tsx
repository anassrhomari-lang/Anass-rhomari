import React from 'react';
import { Shield, Info, Activity, History, ClipboardList, Send, Mic } from 'lucide-react';
import { IsbarData } from '../types';

interface IsbarPanelProps {
  data: IsbarData;
  onChange: (field: keyof IsbarData, value: string) => void;
  onSend: () => void;
}

const IsbarPanel: React.FC<IsbarPanelProps> = ({ data, onChange, onSend }) => {
  const sections = [
    { id: 'identity', label: 'I — Identité', icon: Info, placeholder: 'Nom, âge, service, numéro de chambre...' },
    { id: 'situation', label: 'S — Situation', icon: Activity, placeholder: 'Motif d\'appel, problème actuel...' },
    { id: 'background', label: 'B — Background', icon: History, placeholder: 'Antécédents pertinents, traitements en cours...' },
    { id: 'assessment', label: 'A — Assessment', icon: Shield, placeholder: 'Constantes, évaluation clinique, impression...' },
    { id: 'recommendation', label: 'R — Recommandation', icon: ClipboardList, placeholder: 'Ce que vous attendez du médecin, propositions...' },
  ];

  return (
    <div className="flex-1 flex flex-col bg-black/20 rounded-lg border border-white/5 overflow-hidden">
      <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-clinical-teal/10 rounded-md border border-clinical-teal/20">
            <ClipboardList size={16} className="text-clinical-teal" />
          </div>
          <div>
            <h3 className="text-xs font-black text-white uppercase tracking-widest">Dossier de Soins</h3>
            <p className="text-[9px] text-slate-500 font-mono uppercase">Recueil de données — ISBAR</p>
          </div>
        </div>
        <button 
          onClick={onSend}
          className="bg-clinical-blue text-white px-4 py-2 rounded-md text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-white hover:text-black transition-all shadow-lg shadow-clinical-blue/20"
        >
          <Send size={14} /> Envoyer la Transmission
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sections.map((section) => (
          <div key={section.id} className="space-y-2 group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400 group-focus-within:text-clinical-teal transition-colors">
                <section.icon size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">{section.label}</span>
              </div>
              <button className="text-slate-600 hover:text-clinical-teal transition-colors">
                <Mic size={14} />
              </button>
            </div>
            <textarea
              value={data[section.id as keyof IsbarData]}
              onChange={(e) => onChange(section.id as keyof IsbarData, e.target.value)}
              placeholder={section.placeholder}
              className="w-full bg-white/5 border border-white/5 rounded-lg p-4 text-xs font-mono text-slate-300 focus:border-clinical-teal/30 focus:bg-white/10 outline-none transition-all resize-none h-24 placeholder:text-slate-700"
            />
          </div>
        ))}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Transmission au Médecin</span>
            <Mic size={14} className="text-slate-600" />
          </div>
          <textarea
            placeholder="Votre transmission structurée au médecin..."
            className="w-full bg-white/5 border border-white/5 rounded-lg p-4 text-xs font-mono text-slate-300 focus:border-clinical-blue/30 focus:bg-white/10 outline-none transition-all resize-none h-32 placeholder:text-slate-700"
          />
        </div>
      </div>
    </div>
  );
};

export default IsbarPanel;
