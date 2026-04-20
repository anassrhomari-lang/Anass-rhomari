
import React, { useState, memo, useMemo } from 'react';
import { User, MessageCircle, FileText, FlaskConical, Scan, Eye, FileClock, Stethoscope, Clipboard, AlertCircle } from 'lucide-react';
import { PatientState, TestResult, LogEntry } from '../types';

interface PatientInfoPanelProps {
  patientState: PatientState | null;
  patientDialogues: { timestamp: string, text: string }[];
  testResults: TestResult[];
  logs?: LogEntry[]; 
  labels: any;
  monitorConnected?: boolean;
}

const PatientInfoPanel: React.FC<PatientInfoPanelProps> = memo(({ patientState, patientDialogues, testResults, logs = [], labels, monitorConnected = false }) => {
  const [activeTab, setActiveTab] = useState<'clinical' | 'results' | 'chart'>('clinical');

  // Memoize filtered arrays to avoid recalculation on every render
  const clinicalFindings = useMemo(() => testResults.filter(r => r.type === 'CLINICAL'), [testResults]);
  const labResults = useMemo(() => testResults.filter(r => r.type !== 'CLINICAL'), [testResults]);
  const playerActions = useMemo(() => logs.filter(l => l.source === 'PLAYER').reverse(), [logs]);

  // Vitals summary for the Chart
  // We strictly respect "Don't show vitals if monitor is not connected" rule
  const vitalsText = monitorConnected && patientState ? 
    `BP: ${patientState.vitals.sbp}/${patientState.vitals.dbp} | HR: ${patientState.vitals.hr} | SpO2: ${patientState.vitals.spo2}% | RR: ${patientState.vitals.rr} | T°: ${patientState.vitals.temp}°C | GCS: ${patientState.vitals.gcs}` 
    : "Monitorage non connecté - Aucune donnée";

  // Check if identity/history has been revealed/asked.
  const isHistoryDefault = !patientState?.history || 
                           patientState.history.toLowerCase().includes('unknown') || 
                           patientState.history.toLowerCase().includes('inconnu') ||
                           patientState.history.length < 40;

  // Helper to parse Lab Result Content into a Table if possible
  const renderLabContent = (content: string, type: string) => {
    if (type !== 'LAB') return <p className="text-slate-300 text-xs font-mono leading-relaxed whitespace-pre-wrap">{content}</p>;

    // Heuristic: check if content contains newlines and colon separators "Param: Value"
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    const looksLikeTable = lines.every(line => line.includes(':'));

    if (!looksLikeTable) return <p className="text-slate-300 text-xs font-mono leading-relaxed whitespace-pre-wrap">{content}</p>;

    return (
        <div className="mt-4 w-full overflow-hidden border border-white/5 bg-black/40">
            <table className="w-full text-[10px] md:text-xs font-mono">
                <thead>
                    <tr className="bg-white/5 text-slate-500 text-left border-b border-white/5">
                        <th className="p-3 font-black uppercase tracking-[0.2em]">Paramètre</th>
                        <th className="p-3 font-black uppercase tracking-[0.2em]">Résultat</th>
                        <th className="p-3 font-black uppercase tracking-[0.2em] opacity-50">Référence</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                    {lines.map((line, i) => {
                        // Attempt to parse "Param: Value (Ref: ...)"
                        const parts = line.split(':');
                        const param = parts[0];
                        const rest = parts.slice(1).join(':').trim(); // "7.32 (Ref: 7.35-7.45)"
                        
                        // Try to extract reference
                        let value = rest;
                        let ref = "-";
                        
                        if (rest.includes('(Ref:')) {
                            const splitRef = rest.split('(Ref:');
                            value = splitRef[0].trim();
                            ref = splitRef[1].replace(')', '').trim();
                        } else if (rest.includes('(N:')) {
                             const splitRef = rest.split('(N:');
                            value = splitRef[0].trim();
                            ref = splitRef[1].replace(')', '').trim();
                        }

                        return (
                            <tr key={i} className="hover:bg-clinical-blue/5 transition-colors">
                                <td className="p-3 font-black text-slate-300 uppercase tracking-tight">{param}</td>
                                <td className="p-3 font-black text-clinical-blue text-glow-blue">{value}</td>
                                <td className="p-3 text-slate-600 italic">{ref}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-black/20">
      {/* Tabs */}
      <div className="flex border-b border-white/5 bg-black/40 p-1">
        <button 
            onClick={() => setActiveTab('clinical')}
            className={`flex-1 p-4 text-[11px] font-bold font-display uppercase tracking-widest flex items-center justify-center gap-3 transition-all rounded-xl ${activeTab === 'clinical' ? 'text-black bg-clinical-teal shadow-lg shadow-clinical-teal/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <User size={16} /> <span className="hidden sm:inline">{labels.clinicalTab}</span>
        </button>
        <button 
            onClick={() => setActiveTab('results')}
            className={`flex-1 p-4 text-[11px] font-bold font-display uppercase tracking-widest flex items-center justify-center gap-3 transition-all rounded-xl ${activeTab === 'results' ? 'text-white bg-clinical-blue shadow-lg shadow-clinical-blue/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <FlaskConical size={16} /> <span className="hidden sm:inline">{labels.resultsTab}</span>
        </button>
        <button 
            onClick={() => setActiveTab('chart')}
            className={`flex-1 p-4 text-[11px] font-bold font-display uppercase tracking-widest flex items-center justify-center gap-3 transition-all rounded-xl ${activeTab === 'chart' ? 'text-black bg-clinical-amber shadow-lg shadow-clinical-amber/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <Clipboard size={16} /> <span className="hidden sm:inline">{labels.chartTab}</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-6 custom-scrollbar bg-black/10">
        {activeTab === 'clinical' && (
            <div className="space-y-6">
                {/* Inspection */}
                <div className="bg-white/5 border border-white/10 p-6 relative group hover:border-clinical-teal/30 transition-all rounded-2xl shadow-xl">
                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                        <Eye size={80} />
                    </div>
                    <h3 className="text-clinical-teal text-[11px] font-bold uppercase mb-4 font-display tracking-widest">{labels.inspection}</h3>
                    <p className="text-base text-slate-200 leading-relaxed font-display font-medium">
                        {patientState?.visualCondition}
                    </p>
                </div>

                {/* Clinical Findings (Auscultation, Palpation, etc) */}
                {clinicalFindings.length > 0 && (
                  <div className="bg-white/5 border border-white/10 p-6 rounded-2xl shadow-xl">
                    <h3 className="text-clinical-teal text-[11px] font-bold uppercase mb-5 font-display tracking-widest flex items-center gap-3">
                       <Stethoscope size={18}/> {labels.categories.exam}
                    </h3>
                    <div className="space-y-4">
                        {clinicalFindings.slice().reverse().map((res) => (
                            <div key={res.id} className="border-l-4 border-clinical-teal/30 pl-6 py-3 bg-clinical-teal/5 rounded-r-xl">
                                <div className="flex justify-between items-baseline mb-2">
                                    <span className="text-[11px] font-bold text-clinical-teal uppercase tracking-widest font-display">{res.title}</span>
                                    <span className="text-[10px] text-slate-600 font-display font-bold">{res.timestamp}</span>
                                </div>
                                <p className="text-sm text-slate-300 font-display italic leading-relaxed">"{res.content}"</p>
                            </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* History */}
                <div className="bg-white/5 border border-white/10 p-6 rounded-2xl shadow-xl">
                    <h3 className="text-slate-500 text-[11px] font-bold uppercase mb-4 font-display tracking-widest flex items-center gap-3">
                       <FileClock size={18}/> {labels.history}
                    </h3>
                    <p className="text-sm text-slate-400 font-display leading-relaxed font-medium">
                        {patientState?.history || labels.historyNone}
                    </p>
                </div>

                {/* Dialogues */}
                <div className="space-y-5">
                    <h3 className="text-slate-500 text-[11px] font-bold uppercase flex items-center gap-3 font-display tracking-widest border-b border-white/5 pb-3">
                        <MessageCircle size={18} /> {labels.interactions}
                    </h3>
                    <div className="space-y-5">
                        {/* Current complaint */}
                        {patientState?.complaints && (
                             <div className="bg-clinical-blue/5 p-6 border-l-4 border-clinical-blue relative rounded-r-2xl shadow-lg">
                                <span className="text-[11px] text-clinical-blue font-bold block mb-3 font-display uppercase tracking-widest">{labels.complaint}</span>
                                <p className="italic text-slate-100 text-base leading-relaxed font-display font-medium">"{patientState.complaints}"</p>
                             </div>
                        )}
                        {/* Dialogue History */}
                        <div className="space-y-4 pl-6 border-l-2 border-white/5">
                            {patientDialogues.slice().reverse().map((d, i) => (
                                <div key={i} className="group flex flex-col gap-1.5">
                                    <span className="text-[10px] text-slate-700 font-display font-bold">{d.timestamp}</span>
                                    <div className="text-sm text-slate-400 italic hover:text-slate-200 transition-colors leading-relaxed font-display">
                                        "{d.text}"
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {activeTab === 'results' && (
            <div className="space-y-5">
                {labResults.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center text-slate-800 gap-6 opacity-40">
                        <div className="relative">
                            <Scan size={80} className="animate-pulse" />
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <p className="font-display text-[12px] font-bold uppercase tracking-widest">{labels.noResults}</p>
                            <p className="text-[10px] font-display font-bold uppercase tracking-widest opacity-60">{labels.orderExam}</p>
                        </div>
                    </div>
                ) : (
                    labResults.slice().reverse().map((res) => (
                        <div key={res.id} className="bg-black/40 border border-white/10 overflow-hidden hover:border-clinical-blue/30 transition-all rounded-2xl shadow-xl">
                            <div className="bg-white/5 px-6 py-4 flex justify-between items-center border-b border-white/5">
                                <div className="flex items-center gap-4">
                                    {res.type === 'LAB' ? <FlaskConical size={18} className="text-clinical-blue" /> : <FileText size={18} className="text-clinical-teal" />}
                                    <span className="font-bold text-[11px] text-slate-200 font-display uppercase tracking-widest">{res.title}</span>
                                </div>
                                <span className="text-[10px] text-slate-600 font-display font-bold">{res.timestamp}</span>
                            </div>
                            <div className="p-6">
                                {renderLabContent(res.content, res.type)}
                            </div>
                        </div>
                    ))
                )}
            </div>
        )}

        {activeTab === 'chart' && (
            <div className="space-y-10 bg-black/40 p-8 border border-white/10 min-h-full font-display text-sm relative rounded-2xl shadow-2xl">
                <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                    <Clipboard size={160} />
                </div>

                {/* HEADER: Identification */}
                <div className="border-b border-clinical-amber/20 pb-8">
                    <h3 className="text-clinical-amber font-bold uppercase tracking-widest mb-6 text-[11px] font-display">{labels.chartSections.id}</h3>
                    <div className="grid grid-cols-2 gap-10">
                        <div>
                            <span className="text-[10px] text-slate-600 block uppercase tracking-widest mb-2 font-bold">Nom du Patient</span>
                            <span className="text-white font-black text-lg tracking-tight">
                              {patientState?.identitovigilanceChecked 
                               ? patientState.name 
                               : patientState?.name.split(' ').map(p => p[0] + '.'.repeat(p.length - 1)).join(' ')}
                            </span>
                        </div>
                        <div>
                            <span className="text-[10px] text-slate-600 block uppercase tracking-widest mb-2 font-bold">{labels.ageSex}</span>
                            <span className="text-white font-black text-lg tracking-tight">
                                {!patientState?.identitovigilanceChecked ? "X ANS" : `${patientState?.age} ANS`} / {patientState?.gender}
                            </span>
                        </div>
                    </div>
                </div>

                {/* SECTION I: Anamnese */}
                <div className="space-y-6">
                    <h3 className="text-clinical-amber font-bold uppercase tracking-widest text-[11px] border-b border-white/5 pb-3 font-display">{labels.chartSections.anamnesis}</h3>
                    
                    <div className="pl-6 border-l-2 border-white/10">
                         <span className="text-[10px] text-slate-600 block uppercase tracking-widest mb-3 font-bold">{labels.complaint}</span>
                         <p className="text-slate-200 italic text-sm leading-relaxed font-medium">"{patientState?.complaints || 'N/A'}"</p>
                    </div>

                    <div className="pl-6 border-l-2 border-white/10">
                         <span className="text-[10px] text-slate-600 block uppercase tracking-widest mb-3 font-bold">{labels.history}</span>
                         <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-wrap font-medium">{patientState?.history || labels.historyNone}</p>
                    </div>
                </div>

                {/* SECTION II: Examen Clinique */}
                <div className="space-y-6">
                    <h3 className="text-clinical-amber font-bold uppercase tracking-widest text-[11px] border-b border-white/5 pb-3 font-display">{labels.chartSections.clinical}</h3>
                    
                    <div className="bg-black/60 p-5 border border-white/10 rounded-xl shadow-inner">
                        <span className="text-[10px] text-clinical-teal font-bold block uppercase tracking-widest mb-3">Constantes Vitales</span>
                        <div className={`font-mono text-xs md:text-sm tracking-wider ${monitorConnected ? 'text-clinical-teal text-glow-teal' : 'text-slate-700 italic'}`}>{vitalsText}</div>
                    </div>

                    <div className="pl-6 border-l-2 border-white/10">
                         <span className="text-[10px] text-slate-600 block uppercase tracking-widest mb-3 font-bold">{labels.inspection}</span>
                         <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-wrap font-medium">{patientState?.visualCondition}</p>
                    </div>

                    {clinicalFindings.length > 0 ? (
                        <div className="space-y-3 mt-6">
                             {clinicalFindings.map(res => (
                                 <div key={res.id} className="text-[11px] leading-relaxed flex gap-3">
                                     <span className="text-clinical-teal font-bold uppercase tracking-widest shrink-0">[{res.title}]</span> 
                                     <span className="text-slate-400 font-medium">{res.content}</span>
                                 </div>
                             ))}
                        </div>
                    ) : (
                        <div className="text-[10px] text-slate-700 italic tracking-widest font-bold">AUCUN DOSSIER CLINIQUE TROUVÉ.</div>
                    )}
                </div>

                {/* SECTION III: Paraclinique */}
                <div className="space-y-6">
                    <h3 className="text-clinical-amber font-bold uppercase tracking-widest text-[11px] border-b border-white/5 pb-3 font-display">{labels.chartSections.paraclinical}</h3>
                     {labResults.length > 0 ? (
                        <div className="space-y-4">
                             {labResults.map(res => (
                                 <div key={res.id} className="bg-white/5 p-5 border border-white/10 rounded-xl shadow-lg">
                                     <div className="flex justify-between mb-3">
                                        <span className="text-clinical-blue font-bold text-[11px] uppercase tracking-widest font-display">{res.title}</span>
                                        <span className="text-[10px] text-slate-600 font-display font-bold">{res.timestamp}</span>
                                     </div>
                                     {renderLabContent(res.content, res.type)}
                                 </div>
                             ))}
                        </div>
                    ) : (
                        <div className="text-[10px] text-slate-700 italic tracking-widest font-bold">AUCUNE DONNÉE PARACLINIQUE DISPONIBLE.</div>
                    )}
                </div>

                {/* SECTION IV: Evolution / CAT */}
                <div className="space-y-6">
                    <h3 className="text-clinical-amber font-bold uppercase tracking-widest text-[11px] border-b border-white/5 pb-3 font-display">{labels.chartSections.evolution}</h3>
                    {playerActions.length > 0 ? (
                        <div className="space-y-3 border-l-2 border-white/10 pl-6">
                            {playerActions.map(log => (
                                <div key={log.id} className="text-[11px] py-1.5 flex gap-6">
                                    <span className="text-slate-700 font-display font-bold shrink-0">{log.timestamp}</span>
                                    <span className="text-slate-400 leading-relaxed uppercase tracking-widest font-bold">{log.message}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-[10px] text-slate-700 italic tracking-widest font-bold">EN ATTENTE DE SÉQUENCE D'INTERVENTION...</div>
                    )}
                </div>

            </div>
        )}
      </div>
    </div>
  );
});

export default PatientInfoPanel;
