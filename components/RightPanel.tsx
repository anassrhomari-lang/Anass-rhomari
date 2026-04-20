import React, { useState } from 'react';
import { ClipboardList, Activity, FlaskConical, FileText, Send, X, Mic, User, MessageSquare } from 'lucide-react';
import { LogEntry, PatientState, TestResult, IsbarData, Language } from '../types';
import { VoiceInteractionPanel } from './VoiceInteractionPanel';

interface RightPanelProps {
  patientState: PatientState | null;
  testResults: TestResult[];
  logs: LogEntry[];
  isbarData: IsbarData;
  onIsbarChange: (field: keyof IsbarData, value: string) => void;
  onSendTransmission: () => void;
  onAction: (details: string) => void;
  chatMessages: { role: 'user' | 'patient', text: string, timestamp: string }[];
  isProcessing: boolean;
  isSpeaking: boolean;
  language: Language;
}

type TabId = 'BLOC_NOTE' | 'CLINIQUE' | 'PARACLINIQUES' | 'RESUME';

const PARACLINICAL_TESTS = [
  'GLYCÉMIE CAPILLAIRE', 'BANDELETTE URINAIRE', 'ECG', 'GAZ DU SANG', 'LACTATES', 'NFS', 'IONOGRAMME', 'URÉE / CRÉATININE',
  'TROPONINE', 'BNP', 'D-DIMÈRES', 'CPK', 'CRP', 'PROCALCITONINE', 'HÉMOSTASE', 'BILAN HÉPATIQUE', 'HÉMOCULTURES',
  'GROUPAGE SANGUIN', 'BILAN TOXICOLOGIQUE', 'RADIO THORAX', 'SCANNER CÉRÉBRAL', 'SCANNER THORACO-ABDOMINO-PELVIEN', 'ECHOGRAPHIE'
];

const RightPanel: React.FC<RightPanelProps> = ({ 
  patientState, 
  testResults, 
  logs, 
  isbarData, 
  onIsbarChange, 
  onSendTransmission, 
  onAction,
  chatMessages,
  isProcessing,
  isSpeaking,
  language
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('BLOC_NOTE');
  
  // States used inside tabs
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [clinicInput, setClinicInput] = useState('');
  const [paraInput, setParaInput] = useState('');

  const handleTestToggle = (test: string) => {
      setSelectedTests(prev => prev.includes(test) ? prev.filter(t => t !== test) : [...prev, test]);
  };

  const handleParaOrder = () => {
      if (paraInput.trim()) {
          onAction(paraInput);
          setParaInput('');
      } else if (selectedTests.length > 0) {
          onAction(`BILAN : ${selectedTests.join(', ')}`);
          setSelectedTests([]);
      }
  };

  const handleClinicOrder = () => {
    if (clinicInput.trim()) {
        onAction(clinicInput);
        setClinicInput('');
    }
  };

  const renderLabContent = (content: string) => {
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    const looksLikeTable = lines.every(line => line.includes(':'));
    if (!looksLikeTable) return <p className="text-slate-300 text-xs whitespace-pre-wrap">{content}</p>;
    return (
        <div className="mt-2 w-full overflow-hidden border border-slate-700/50 rounded-sm bg-black/20">
            <table className="w-full text-[10px]">
                <tbody className="divide-y divide-slate-800">
                    {lines.map((line, i) => {
                        const parts = line.split(':');
                        const param = parts[0];
                        const rest = parts.slice(1).join(':').trim(); 
                        return (
                            <tr key={i} className="hover:bg-white/5">
                                <td className="p-1.5 font-bold text-slate-400 pl-3">{param}</td>
                                <td className="p-1.5 font-mono text-teal-300 text-right pr-3">{rest}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'BLOC_NOTE':
        return (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-white">Dossier de Soins</h2>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Recueil de données — ISBAR</p>
                </div>
                <button 
                  onClick={onSendTransmission}
                  className="px-4 py-2 bg-blue-600/20 text-blue-400 border border-blue-600/50 hover:bg-blue-600/30 transition-colors rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                >
                    <Send size={14} /> Envoyer la Transmission
                </button>
            </div>
            
            <div className="space-y-4">
                {/* I - Identité */}
                <div className="bg-[#111424] border border-[#232942] rounded-xl p-4 group focus-within:border-white/20 transition-colors relative">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-3">
                             <div className="w-6 h-6 rounded bg-[#232942] flex items-center justify-center text-[10px] font-bold text-slate-300">I</div>
                             <span className="text-xs font-bold text-slate-300">I — Identité</span>
                         </div>
                         <button className="p-1.5 rounded-full bg-[#1A1E30] text-slate-400 hover:text-white hover:bg-[#232942] transition-colors">
                             <Mic size={14} />
                         </button>
                     </div>
                     <textarea 
                        className="w-full bg-transparent text-slate-400 text-sm placeholder-slate-600 border-none outline-none resize-none min-h-[40px]"
                        placeholder="Nom, âge, service, numéro de chambre..."
                        value={isbarData.identity}
                        onChange={(e) => onIsbarChange('identity', e.target.value)}
                     />
                </div>

                {/* S - Situation */}
                <div className="bg-[#111424] border border-[#232942] rounded-xl p-4 group focus-within:border-white/20 transition-colors relative">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-3">
                             <div className="w-6 h-6 rounded bg-[#232942] flex items-center justify-center text-[10px] font-bold text-slate-300">S</div>
                             <span className="text-xs font-bold text-slate-300">S — Situation</span>
                         </div>
                         <button className="p-1.5 rounded-full bg-[#1A1E30] text-slate-400 hover:text-white hover:bg-[#232942] transition-colors">
                             <Mic size={14} />
                         </button>
                     </div>
                     <textarea 
                        className="w-full bg-transparent text-slate-400 text-sm placeholder-slate-600 border-none outline-none resize-none min-h-[40px]"
                        placeholder="Motif d'appel, problème actuel..."
                        value={isbarData.situation}
                        onChange={(e) => onIsbarChange('situation', e.target.value)}
                     />
                </div>

                {/* B - Background */}
                <div className="bg-[#111424] border border-[#232942] rounded-xl p-4 group focus-within:border-white/20 transition-colors relative">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-3">
                             <div className="w-6 h-6 rounded bg-[#232942] flex items-center justify-center text-[10px] font-bold text-slate-300">B</div>
                             <span className="text-xs font-bold text-slate-300">B — Background</span>
                         </div>
                         <button className="p-1.5 rounded-full bg-[#1A1E30] text-slate-400 hover:text-white hover:bg-[#232942] transition-colors">
                             <Mic size={14} />
                         </button>
                     </div>
                     <textarea 
                        className="w-full bg-transparent text-slate-400 text-sm placeholder-slate-600 border-none outline-none resize-none min-h-[40px]"
                        placeholder="Antécédents pertinents, traitements en cours..."
                        value={isbarData.background}
                        onChange={(e) => onIsbarChange('background', e.target.value)}
                     />
                </div>

                {/* A - Assessment */}
                <div className="bg-[#111424] border border-[#232942] rounded-xl p-4 group focus-within:border-white/20 transition-colors relative">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-3">
                             <div className="w-6 h-6 rounded bg-[#232942] flex items-center justify-center text-[10px] font-bold text-slate-300">A</div>
                             <span className="text-xs font-bold text-slate-300">A — Assessment</span>
                         </div>
                         <button className="p-1.5 rounded-full bg-[#1A1E30] text-slate-400 hover:text-white hover:bg-[#232942] transition-colors">
                             <Mic size={14} />
                         </button>
                     </div>
                     <textarea 
                        className="w-full bg-transparent text-slate-400 text-sm placeholder-slate-600 border-none outline-none resize-none min-h-[40px]"
                        placeholder="Constantes, évaluation clinique, impression..."
                        value={isbarData.assessment}
                        onChange={(e) => onIsbarChange('assessment', e.target.value)}
                     />
                </div>

                {/* R - Recommendation */}
                <div className="bg-[#111424] border border-[#232942] rounded-xl p-4 group focus-within:border-white/20 transition-colors relative">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-3">
                             <div className="w-6 h-6 rounded bg-[#232942] flex items-center justify-center text-[10px] font-bold text-slate-300">R</div>
                             <span className="text-xs font-bold text-slate-300">R — Recommendation</span>
                         </div>
                         <button className="p-1.5 rounded-full bg-[#1A1E30] text-slate-400 hover:text-white hover:bg-[#232942] transition-colors">
                             <Mic size={14} />
                         </button>
                     </div>
                     <textarea 
                        className="w-full bg-transparent text-slate-400 text-sm placeholder-slate-600 border-none outline-none resize-none min-h-[40px]"
                        placeholder="Actions attendues, prescription, urgence..."
                        value={isbarData.recommendation}
                        onChange={(e) => onIsbarChange('recommendation', e.target.value)}
                     />
                </div>
            </div>
          </div>
        );
      case 'CLINIQUE':
        return (
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
             <div className="bg-[#111424] border border-[#232942] rounded-xl p-4">
                 <h3 className="text-clinical-teal text-[10px] uppercase font-bold tracking-widest flex items-center gap-2 mb-3">
                     <Activity size={12} /> Inspection Visuelle
                 </h3>
                 <p className="text-sm text-slate-300 leading-relaxed">
                     {patientState?.visualCondition || "Patient stable. Évaluation initiale en cours."}
                 </p>
             </div>

              <div>
                  <h3 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-3 px-2">Examens Cliniques</h3>
                  <div className="relative">
                      <form onSubmit={(e) => { e.preventDefault(); handleClinicOrder(); }}>
                        <input 
                          type="text" 
                          placeholder="Ex : Ausculter les poumons, GCS, examen abdominal..." 
                          className="w-full bg-black/40 border border-white/10 rounded-full pl-4 pr-32 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-clinical-teal/50"
                          value={clinicInput}
                          onChange={(e) => setClinicInput(e.target.value)}
                        />
                        <button type="submit" className="absolute right-1 top-1 bottom-1 px-4 bg-[#111424] border border-[#232942] hover:bg-white/5 text-clinical-teal rounded-full text-[10px] uppercase tracking-widest font-bold transition-colors flex items-center gap-2">
                             <Mic size={10} /> Ordre
                        </button>
                      </form>
                  </div>
              </div>

              <div className="h-[350px] flex flex-col">
                  <h3 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-3 px-2 flex items-center gap-2">
                      <MessageSquare size={12} /> Dialogue Patient
                  </h3>
                  <div className="flex-1 min-h-0 bg-black/20 rounded-xl border border-white/5 overflow-hidden">
                      <VoiceInteractionPanel 
                          language={language}
                          patientState={patientState}
                          messages={chatMessages}
                          transcript=""
                          isProcessing={isProcessing}
                          isPatientSpeaking={isSpeaking}
                      />
                  </div>
              </div>

             <div>
                 <h3 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-3 px-2">Contexte & Transmission</h3>
                 <div className="bg-[#111424] border border-[#232942] rounded-xl p-4">
                     <p className="text-sm text-slate-300 leading-relaxed">
                         {patientState?.history || "Aucun historique disponible."}
                     </p>
                 </div>
             </div>
          </div>
        );
      case 'PARACLINIQUES':
        const paraclinicalResults = testResults.filter(r => r.type === 'LAB' || r.type === 'IMAGING').reverse();
        return (
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
             <div>
                 <h3 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-3 px-2">Examens Paracliniques</h3>
                 <div className="relative">
                     <form onSubmit={(e) => { e.preventDefault(); handleParaOrder(); }}>
                        <input 
                          type="text" 
                          placeholder="Saisir un ordre paraclinique..." 
                          className="w-full bg-[#111424]/50 border border-white/10 rounded-full pl-4 pr-32 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-clinical-blue/50"
                          value={paraInput}
                          onChange={(e) => setParaInput(e.target.value)}
                        />
                        <button type="submit" className="absolute right-1 top-1 bottom-1 px-4 bg-clinical-purple/10 border border-clinical-purple/30 hover:bg-clinical-purple/20 text-clinical-purple rounded-full text-[10px] uppercase tracking-widest font-bold transition-colors flex items-center gap-2">
                             <Send size={10} /> Ordre
                        </button>
                     </form>
                 </div>
             </div>

             <div className="pt-2">
                 <h3 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest mb-3 px-2">Sélection Rapide de Bilans</h3>
                 <div className="flex flex-wrap gap-2">
                     {PARACLINICAL_TESTS.map(test => (
                         <button 
                             key={test}
                             onClick={() => handleTestToggle(test)}
                             className={`px-3 py-1.5 rounded flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider transition-colors border ${selectedTests.includes(test) ? 'bg-clinical-purple/20 border-clinical-purple/50 text-clinical-purple' : 'bg-[#111424] border-[#232942] text-slate-400 hover:border-slate-500'}`}
                         >
                             <div className={`w-3 h-3 rounded-sm border flex items-center justify-center ${selectedTests.includes(test) ? 'border-clinical-purple bg-clinical-purple text-black' : 'border-slate-500'}`}>
                                 {selectedTests.includes(test) && <span className="text-[8px]">✓</span>}
                             </div>
                             {test}
                         </button>
                     ))}
                 </div>
                 {selectedTests.length > 0 && (
                     <button 
                        onClick={handleParaOrder}
                        className="w-full mt-4 py-3 bg-clinical-purple/10 text-clinical-purple border border-clinical-purple/30 hover:bg-clinical-purple/20 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                     >
                         <Send size={14} /> Demander les bilans cochés
                     </button>
                 )}
             </div>

             <div className="mt-8 border-t border-dashed border-white/10 pt-8">
                 {paraclinicalResults.length === 0 ? (
                    <div className="flex border border-dashed border-white/10 rounded-xl flex-col items-center justify-center text-slate-600 py-16">
                        <FlaskConical size={32} strokeWidth={1} />
                        <span className="text-[10px] font-mono uppercase tracking-widest mt-4">Aucun Résultat Paraclinique</span>
                    </div>
                 ) : (
                    <div className="space-y-4">
                      {paraclinicalResults.map(result => (
                         <div key={result.id} className="bg-[#111424] border border-[#232942] rounded-xl overflow-hidden">
                             <div className="p-3 bg-[#1A1E30] flex items-center justify-between border-b border-[#232942]">
                                <span className="text-xs font-bold text-clinical-blue">{result.title}</span>
                                <span className="text-[9px] text-slate-500 font-mono">{result.timestamp}</span>
                             </div>
                             <div className="p-4">
                                {renderLabContent(result.content)}
                             </div>
                         </div>
                      ))}
                    </div>
                 )}
             </div>
          </div>
        );
      case 'RESUME':
        return (
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
             <div className="flex items-center gap-2 mb-2">
                 <User size={12} className="text-clinical-amber" />
                 <span className="text-[10px] uppercase font-bold tracking-widest text-clinical-amber">Résumé</span>
             </div>

             {/* DOSSIER PATIENT Context block */}
             <div className="bg-[#111424] border border-[#232942] left-border-amber p-4 rounded-xl">
                 <h4 className="text-[8px] text-slate-500 uppercase tracking-widest font-mono mb-2">Contexte / SBAR</h4>
                 <p className="text-sm text-slate-300">{patientState?.history || "Non renseigné."}</p>
             </div>

             <div className="grid grid-cols-1 gap-4">
                 <div className="bg-[#111424] border border-[#232942] p-4 rounded-xl">
                     <h4 className="text-[8px] text-slate-500 uppercase tracking-widest font-mono mb-2">Situation Actuelle</h4>
                     <p className="text-sm text-slate-300">{isbarData.situation || "Non renseigné"}</p>
                 </div>
             </div>

             {/* Identity block */}
             <div className="mt-4 bg-clinical-teal/5 border border-clinical-teal/20 rounded-xl p-6 relative overflow-hidden">
                 <User size={120} className="absolute -right-10 -bottom-10 text-clinical-teal/10 rotate-12" />
                 <h4 className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Identité Patient</h4>
                 <div className="text-4xl font-black text-white tracking-tighter mb-1">
                   {patientState?.identitovigilanceChecked 
                    ? patientState.name 
                    : patientState?.name.split(' ').map(p => p[0] + '.'.repeat(p.length-1)).join(' ')}
                   {!patientState?.identitovigilanceChecked && ", Age: X"}
                 </div>
                 <div className="text-sm font-mono text-clinical-teal uppercase tracking-widest">
                   {patientState?.identitovigilanceChecked ? `${patientState.age} ANS / ${patientState.gender}` : `DONNÉES RESTREINTES / ${patientState?.gender}`}
                 </div>
                 
                 <div className="mt-8 pt-4 border-t border-white/10 text-[9px] font-mono text-slate-500 uppercase tracking-widest">
                     ID: XZCSNT5K • ADMISSION: 10:33:43
                 </div>
             </div>
          </div>
        );
    }
  };

  const getHeaderInfo = () => {
      switch (activeTab) {
          case 'BLOC_NOTE': return { title: 'BLOC NOTES', icon: FileText, color: 'text-clinical-amber' };
          case 'CLINIQUE': return { title: 'CLINIQUE', icon: Activity, color: 'text-clinical-teal' };
          case 'PARACLINIQUES': return { title: 'ANALYTIQUE', icon: FlaskConical, color: 'text-clinical-blue' };
          case 'RESUME': return { title: 'RÉSUMÉ', icon: ClipboardList, color: 'text-clinical-amber' };
      }
  };

  const header = getHeaderInfo();

  return (
    <div className="h-full flex flex-col pt-1 bg-[#090b14]">
      {/* Dynamic Header */}
      <div className="px-5 py-3 border-b border-white/5 flex items-center gap-3 bg-[#090b14]">
          <header.icon size={14} className={header.color} />
          <span className={`text-[11px] font-black uppercase tracking-widest ${header.color}`}>{header.title}</span>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col relative z-10 bg-[#0c0f1c]/50">
          {renderContent()}
      </div>

      {/* Bottom Tabs Navigation - Redesigned */}
      <div className="h-20 shrink-0 bg-[#0a0c10] border-t border-white/5 p-2 flex items-center justify-around relative z-20 gap-2 px-2">
          {[
              { id: 'BLOC_NOTE', label: 'Dossier ISBAR', icon: FileText, actColorClass: 'text-amber-400', clsAct: 'bg-amber-500/20 text-amber-400', clsIn: 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5' },
              { id: 'CLINIQUE', label: 'Clinique', icon: Activity, actColorClass: 'text-teal-400', clsAct: 'bg-teal-500/20 text-teal-400', clsIn: 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5' },
              { id: 'PARACLINIQUES', label: 'Paracliniques', icon: FlaskConical, actColorClass: 'text-fuchsia-400', clsAct: 'bg-fuchsia-500/20 text-fuchsia-400', clsIn: 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5' },
              { id: 'RESUME', label: 'Résumé', icon: ClipboardList, actColorClass: 'text-blue-400', clsAct: 'bg-blue-500/20 text-blue-400', clsIn: 'bg-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5' }
          ].map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                  <button 
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as TabId)}
                      className={`flex-1 h-full rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all duration-300 ${isActive ? tab.clsAct : tab.clsIn}`}
                  >
                      <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} className="mb-0.5" />
                      <span className={`text-[10px] sm:text-xs font-semibold tracking-wide ${isActive ? tab.actColorClass : ''}`}>
                          {tab.label}
                      </span>
                  </button>
              );
          })}
      </div>
    </div>
  );
};

export default RightPanel;
