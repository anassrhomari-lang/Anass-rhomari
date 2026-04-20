
import React, { useState, memo } from 'react';
import { FileText, MessageCircle, ClipboardList, PenTool } from 'lucide-react';
import { LogEntry, IsbarData } from '../types';

interface DossierPanelProps {
  logs: LogEntry[];
  isbarData: IsbarData;
  onEditDiagnosis: () => void;
}

const DossierPanel: React.FC<DossierPanelProps> = memo(({ logs, isbarData, onEditDiagnosis }) => {
  // Filter logs for patient history (questions/answers)
  const patientHistory = logs.filter(log => 
    (log.source === 'PLAYER' && (log.message.includes('?') || log.message.toLowerCase().includes('interrog'))) ||
    (log.source === 'PATIENT') ||
    (log.source === 'FAMILY')
  ).reverse();

  return (
    <div className="h-full flex flex-col glass-panel overflow-hidden">
      <div className="p-3 border-b border-white/5 flex items-center justify-between bg-white/5 shrink-0">
         <div className="flex items-center gap-2">
            <FileText size={14} className="text-clinical-teal" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Dossier Patient & Entretiens</span>
         </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-black/20 space-y-6">
        
        {/* BLOC NOTES D'ADMISSION */}
        <div className="bg-black/40 border border-white/10 rounded-lg overflow-hidden">
             <div className="flex items-center justify-between p-3 border-b border-white/5 bg-clinical-amber/5">
                <div className="flex items-center gap-2 text-clinical-amber">
                    <ClipboardList size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Résumé ISBAR</span>
                </div>
                <button 
                  onClick={onEditDiagnosis}
                  className="px-3 py-1 bg-clinical-amber/20 hover:bg-clinical-amber/30 text-clinical-amber rounded transition-colors flex items-center gap-2"
                >
                    <PenTool size={10} />
                    <span className="text-[8px] font-bold uppercase tracking-widest">Éditer</span>
                </button>
             </div>
             
             <div className="p-4 space-y-4">
                 <div>
                    <h4 className="text-[10px] text-slate-500 font-mono uppercase mb-1">Résumé Situation</h4>
                    <p className="text-sm text-slate-300 min-h-[1.5rem]">
                        {isbarData.situation || <span className="text-slate-600 italic">Non renseigné...</span>}
                    </p>
                 </div>
                 <div>
                    <h4 className="text-[10px] text-slate-500 font-mono uppercase mb-1">Assessment / Évaluation</h4>
                    <p className="text-sm text-slate-300 min-h-[1.5rem]">
                        {isbarData.assessment || <span className="text-slate-600 italic">Non renseigné...</span>}
                    </p>
                 </div>
             </div>
        </div>

        <div className="h-px bg-white/5 w-full"></div>

        {/* HISTORIQUE PATIENT (Questions & Réponses) */}
        <div>
           <div className="mb-4">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Historique des Entretiens</span>
           </div>
           
           <div className="space-y-4">
                {patientHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-slate-800 py-10 opacity-40">
                    <MessageCircle size={32} strokeWidth={1} />
                    <span className="text-[10px] font-mono uppercase tracking-widest mt-4">Aucun entretien enregistré</span>
                  </div>
                ) : (
                  patientHistory.map((log) => (
                    <div key={log.id} className={`p-4 rounded-lg border ${log.source === 'PLAYER' ? 'bg-clinical-teal/5 border-clinical-teal/20' : 'bg-clinical-blue/5 border-clinical-blue/20'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className={`text-[8px] font-black uppercase tracking-widest ${log.source === 'PLAYER' ? 'text-clinical-teal' : 'text-clinical-blue'}`}>
                          {log.source === 'PLAYER' ? 'Question Infirmier' : 'Réponse Patient'}
                        </span>
                        <span className="text-[8px] text-slate-600 font-mono">{log.timestamp}</span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed italic">"{log.message}"</p>
                    </div>
                  ))
                )}
           </div>
        </div>
      </div>
    </div>
  );
});

export default DossierPanel;
