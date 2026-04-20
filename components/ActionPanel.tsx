
import React, { useState, memo, useMemo } from 'react';
import { FlaskConical, Stethoscope, Pill, Syringe, Activity, ChevronDown, Lightbulb, MessageCircle, Send } from 'lucide-react';
import VoiceComms from './VoiceComms';
import { PatientState, Language, LogEntry, TestResult } from '../types';

interface ActionPanelProps {
  onAction: (actionType: string, details: string) => void;
  onVoiceAction?: (text: string) => void;
  isSpeaking?: boolean;
  communicationTarget: string;
  monitorConnected?: boolean;
  labels: any;
  patientState: PatientState | null;
  language: Language;
  logs: LogEntry[];
  testResults: TestResult[];
  isTrainingMode?: boolean;
  onHint?: () => void;
}

const ActionPanel: React.FC<ActionPanelProps> = memo(({ 
  onAction, 
  onVoiceAction,
  isSpeaking,
  communicationTarget,
  monitorConnected,
  labels, 
  patientState, 
  language, 
  logs, 
  testResults, 
  isTrainingMode, 
  onHint 
}) => {
  const [customInput, setCustomInput] = useState('');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customInput.trim()) {
      onAction('custom', customInput);
      setCustomInput('');
    }
  };

  const handleVoiceTranscript = (text: string) => {
    setCustomInput(text);
  };

  const handleFinalTranscript = (text: string) => {
    if (onVoiceAction && communicationTarget !== 'NONE') {
      onVoiceAction(text);
      setCustomInput('');
    }
  };

  // Helper to parse Lab Result Content into a Table if possible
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

  // Unified Dashboard View: Shows all logs and results chronologically
  const dashboardItems = useMemo(() => {
    if (!patientState) return [];

    const items: any[] = [];

    // Add clinical results
    testResults.filter(r => r.type === 'CLINICAL').forEach(r => {
      items.push({
        id: r.id,
        timestamp: r.timestamp,
        title: r.title,
        content: r.content,
        type: 'result_clinical',
        category: 'exam'
      });
    });

    // Add lab/imaging results
    testResults.filter(r => r.type === 'LAB' || r.type === 'IMAGING').forEach(r => {
      items.push({
        id: r.id,
        timestamp: r.timestamp,
        title: r.title,
        content: r.content,
        type: 'result_lab',
        category: 'labs'
      });
    });

    // Add logs
    logs.forEach(l => {
      let category = 'other';
      const msg = l.message.toLowerCase();
      if (msg.includes('?') || msg.includes('demand') || msg.includes('interrog')) category = 'interrogate';
      else if (msg.includes('mg') || msg.includes(' g ') || msg.includes('inject') || msg.includes('perf') || msg.includes('donn')) category = 'meds';
      else if (msg.includes('pos') || msg.includes('mettr') || msg.includes('aspir') || msg.includes('sond')) category = 'procedure';
      else if (msg.includes('scop') || msg.includes('monit') || msg.includes('ecg') || msg.includes('tens')) category = 'monitor';

      items.push({
        id: l.id,
        timestamp: l.timestamp,
        title: l.message,
        content: l.source === 'MENTOR' ? "Conseil Pédagogique (Mode Entraînement)" : "Action enregistrée.",
        type: l.source === 'MENTOR' ? 'hint' : 'log',
        category
      });
    });

    // Sort by timestamp (newest first)
    return items.sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime();
        const timeB = new Date(b.timestamp).getTime();
        return timeB - timeA;
    });
  }, [logs, testResults, patientState]);

  // Specific Card Renders
  const renderItem = (item: any) => {
      const isExpanded = expandedItemId === item.id;
      
      // INTERROGATION STYLE
      if (item.category === 'interrogate' && item.type === 'log') {
          return (
              <div key={item.id} className="bg-clinical-blue/5 border border-clinical-blue/20 p-5 mb-4 relative group overflow-hidden rounded-lg shadow-lg">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-clinical-blue"></div>
                  <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] text-clinical-blue font-bold font-display uppercase tracking-widest flex items-center gap-2">
                          <MessageCircle size={14} /> Communication
                      </span>
                      <span className="text-[10px] text-slate-600 font-display font-bold">{item.timestamp}</span>
                  </div>
                  <div className="text-base text-white font-display font-medium italic leading-relaxed">"{item.title}"</div>
              </div>
          );
      }

      // MEDS STYLE
      if (item.category === 'meds' && item.type === 'log') {
          return (
              <div key={item.id} className="bg-clinical-teal/5 border border-clinical-teal/20 p-5 mb-4 flex items-center justify-between group hover:border-clinical-teal/40 transition-all rounded-lg shadow-lg">
                  <div className="flex items-center gap-5">
                      <div className="bg-clinical-teal/10 p-4 text-clinical-teal border border-clinical-teal/20 rounded-lg">
                          <Pill size={20} />
                      </div>
                      <div>
                          <div className="text-sm font-bold text-white font-display uppercase tracking-wide">{item.title}</div>
                          <div className="text-[10px] text-clinical-teal/60 font-display font-bold">{item.timestamp}</div>
                      </div>
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold font-display uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full border border-white/5">Administré</div>
              </div>
          );
      }

      // PROCEDURE STYLE
      if (item.category === 'procedure' && item.type === 'log') {
        return (
            <div key={item.id} className="bg-clinical-red/5 border border-clinical-red/20 p-5 mb-4 flex items-center justify-between group hover:border-clinical-red/40 transition-all rounded-lg shadow-lg">
                <div className="flex items-center gap-5">
                    <div className="bg-clinical-red/10 p-4 text-clinical-red border border-clinical-red/20 rounded-lg">
                        <Syringe size={20} />
                    </div>
                    <div>
                        <div className="text-sm font-bold text-white font-display uppercase tracking-wide">{item.title}</div>
                        <div className="text-[10px] text-clinical-red/60 font-display font-bold">{item.timestamp}</div>
                    </div>
                </div>
                <div className="text-[10px] text-slate-600 font-bold font-display uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full border border-white/5">Exécuté</div>
            </div>
        );
    }

      // LABS / EXAMS STYLE (Expandable)
      if (item.type === 'result_lab' || item.type === 'result_clinical') {
          const isLab = item.type === 'result_lab';
          return (
            <div key={item.id} className="bg-black/40 border border-white/10 mb-4 overflow-hidden transition-all hover:border-white/20 rounded-lg shadow-lg">
                <button 
                    onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                    className="w-full text-left p-5 flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                    <div className="flex items-center gap-5 overflow-hidden">
                        <div className={`p-3 border rounded-lg ${isLab ? 'bg-clinical-blue/10 border-clinical-blue/30 text-clinical-blue' : 'bg-clinical-teal/10 border-clinical-teal/30 text-clinical-teal'}`}>
                            {isLab ? <FlaskConical size={18} /> : <Stethoscope size={18} />}
                        </div>
                        <span className={`text-sm font-bold font-display uppercase truncate tracking-wide ${isLab ? 'text-clinical-blue' : 'text-clinical-teal'}`}>
                            {item.title}
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-[10px] text-slate-600 font-display font-bold">{item.timestamp}</span>
                        <ChevronDown size={20} className={`transition-transform duration-500 text-slate-500 ${isExpanded ? 'rotate-180 text-white' : ''}`} />
                    </div>
                </button>
                
                <div className={`transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="p-6 bg-black/40 border-t border-white/5">
                        {isLab ? renderLabContent(item.content) : (
                            <div className={`text-sm font-display text-slate-300 whitespace-pre-wrap leading-relaxed border-l-2 pl-6 ${isLab ? 'border-clinical-blue/30' : 'border-clinical-teal/30'}`}>
                                {item.content}
                            </div>
                        )}
                    </div>
                </div>
            </div>
          );
      }

      // DEFAULT / HINT STYLE
      return (
        <div key={item.id} className={`p-5 mb-4 border relative overflow-hidden rounded-lg shadow-lg ${item.type === 'hint' ? 'bg-clinical-amber/5 border-clinical-amber/20' : 'bg-black/40 border-white/10'}`}>
            {item.type === 'hint' && <div className="absolute top-0 left-0 w-1.5 h-full bg-clinical-amber"></div>}
            <div className="flex justify-between items-start mb-3">
                <span className={`text-[10px] font-bold font-display uppercase tracking-widest ${item.type === 'hint' ? 'text-clinical-amber' : 'text-slate-600'}`}>
                    {item.type === 'hint' ? 'Conseil du Mentor' : 'Journal Système'}
                </span>
                <span className="text-[10px] text-slate-600 font-display font-bold">{item.timestamp}</span>
            </div>
            <div className={`text-sm font-display font-medium leading-relaxed ${item.type === 'hint' ? 'text-clinical-amber/90 italic' : 'text-slate-300'}`}>
                {item.title}
            </div>
        </div>
      );
  };

  return (
    <div className="h-full flex flex-col relative">
      
      {/* Content: THE DASHBOARD - Unified Feed */}
      <div className="flex-1 p-4 overflow-y-auto bg-black/20 custom-scrollbar relative overscroll-contain">
        {dashboardItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-800 gap-4 opacity-40">
                <Activity size={48} strokeWidth={1} className="animate-pulse" />
                <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-mono uppercase tracking-[0.4em]">Aucun flux de données</span>
                    <span className="text-[8px] font-mono uppercase tracking-widest">Initialiser la séquence d'actions</span>
                </div>
            </div>
        ) : (
            <div className="space-y-2 pb-6">
                {dashboardItems.map(renderItem)}
            </div>
        )}
        <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-clinical-bg to-transparent pointer-events-none"></div>
      </div>

      {/* Footer Area with Voice and Input */}
      <div className="p-4 bg-black/60 border-t border-white/5 backdrop-blur-3xl z-20 shrink-0 shadow-2xl rounded-b-lg">
        <div className="flex gap-3 items-center h-12">
          
          {/* Hint Button (Training Only) - Compact */}
          {isTrainingMode && onHint && (
             <button
               onClick={onHint}
               className="w-12 h-12 flex items-center justify-center bg-clinical-amber/10 hover:bg-clinical-amber/20 text-clinical-amber border border-clinical-amber/20 hover:border-clinical-amber/50 transition-all rounded-lg disabled:opacity-50"
               title="Demander une suggestion (IA)"
               disabled={!patientState}
             >
                <Lightbulb size={20} />
             </button>
          )}

          {/* Text Input with Integrated Buttons */}
          <form onSubmit={handleCustomSubmit} className="relative flex-1 flex items-center bg-black/40 border border-white/10 rounded-lg focus-within:border-clinical-teal/50 transition-all group overflow-hidden h-full">
             <div className="pl-1">
                <VoiceComms 
                  language={language} 
                  onTranscript={setCustomInput}
                  onFinalTranscript={(text) => {
                    setCustomInput(text);
                  }}
                  disabled={!patientState}
                  isListening={communicationTarget !== 'NONE' && !isSpeaking}
                  iconOnly
                />
             </div>

             <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={labels.searchPlaceholder.toUpperCase()}
                className="flex-1 h-full bg-transparent px-3 py-2 text-white placeholder-slate-700 focus:outline-none font-display font-medium text-sm transition-all uppercase tracking-wide"
             />
             
             <button
                type="submit"
                disabled={!customInput.trim()}
                className="h-full px-5 flex items-center justify-center text-slate-500 hover:text-clinical-teal transition-colors disabled:opacity-50 border-l border-white/5 bg-white/5 hover:bg-white/10"
             >
                <Send size={18} />
             </button>

             <div className="absolute bottom-0 left-0 h-[1px] bg-clinical-teal w-0 group-focus-within:w-full transition-all duration-500 shadow-[0_0_10px_#00f5d4]"></div>
          </form>
          
        </div>
      </div>
    </div>
  );
});

export default ActionPanel;
