
import React, { useEffect, useRef, memo } from 'react';
import { LogEntry } from '../types';

interface LogPanelProps {
  logs: LogEntry[];
  waitingMessage: string;
}

const LogPanel: React.FC<LogPanelProps> = memo(({ logs, waitingMessage }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getTypeStyles = (type: LogEntry['type']) => {
    switch (type) {
      case 'critical': return 'text-clinical-red border-l-clinical-red bg-clinical-red/5 hover:bg-clinical-red/10';
      case 'warning': return 'text-clinical-amber border-l-clinical-amber bg-clinical-amber/5 hover:bg-clinical-amber/10';
      case 'success': return 'text-clinical-teal border-l-clinical-teal bg-clinical-teal/5 hover:bg-clinical-teal/10';
      default: return 'text-slate-300 border-l-slate-600 bg-[#1A1E30] hover:bg-[#232942]';
    }
  };

  return (
    <div className="h-full overflow-y-auto overscroll-contain p-4 font-sans text-sm space-y-3 bg-[#0c0f1c] custom-scrollbar">
      {logs.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full opacity-30 gap-4">
            <div className="w-10 h-10 border-4 border-t-transparent border-clinical-teal rounded-full animate-spin"></div>
            <span className="text-slate-400 font-bold uppercase tracking-widest animate-pulse">{waitingMessage}</span>
        </div>
      )}
      
      {logs.map((log) => (
        <div key={log.id} className={`p-4 border-l-4 transition-colors rounded-r-xl shadow-md ${getTypeStyles(log.type)}`}>
          <div className="flex gap-4 mb-2 text-[10px] font-mono font-bold">
            <span className="text-clinical-teal">[{log.timestamp}]</span>
            <span className="uppercase tracking-widest text-slate-500">//{log.source}</span>
          </div>
          <p className="whitespace-pre-wrap leading-relaxed">{log.message}</p>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
});

export default LogPanel;
