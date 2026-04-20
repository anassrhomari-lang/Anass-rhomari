import React, { useState, memo } from 'react';
import { FlaskConical, ChevronDown } from 'lucide-react';
import { TestResult } from '../types';

interface ParaDossierPanelProps {
  testResults: TestResult[];
}

const ParaDossierPanel: React.FC<ParaDossierPanelProps> = memo(({ testResults }) => {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  const paraclinicalResults = testResults.filter(r => r.type === 'LAB' || r.type === 'IMAGING').reverse();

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

  return (
    <div className="h-full flex flex-col glass-panel overflow-hidden">
      <div className="p-3 border-b border-white/5 flex items-center justify-between bg-white/5 shrink-0">
         <div className="flex items-center gap-2">
            <FlaskConical size={14} className="text-clinical-blue" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Dossier Paraclinique</span>
         </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-black/20">
          <div className="space-y-4">
            {paraclinicalResults.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-800 py-20 opacity-40">
                <FlaskConical size={48} strokeWidth={1} />
                <span className="text-[10px] font-mono uppercase tracking-widest mt-4">Aucun examen paraclinique</span>
              </div>
            ) : (
              paraclinicalResults.map((result) => {
                const isExpanded = expandedItemId === result.id;
                return (
                  <div key={result.id} className="bg-black/40 border border-white/10 rounded-lg overflow-hidden transition-all hover:border-white/20">
                    <button 
                      onClick={() => setExpandedItemId(isExpanded ? null : result.id)}
                      className="w-full text-left p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-clinical-blue/10 border border-clinical-blue/30 text-clinical-blue rounded-lg">
                          <FlaskConical size={14} />
                        </div>
                        <span className="text-xs font-bold text-clinical-blue uppercase tracking-wide truncate max-w-[200px]">
                          {result.title}
                        </span>
                      </div>
                      <ChevronDown size={16} className={`transition-transform duration-300 text-slate-500 ${isExpanded ? 'rotate-180 text-white' : ''}`} />
                    </button>
                    {isExpanded && (
                      <div className="p-4 bg-black/40 border-t border-white/5 animate-fade-in">
                        {renderLabContent(result.content)}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
      </div>
    </div>
  );
});

export default ParaDossierPanel;
