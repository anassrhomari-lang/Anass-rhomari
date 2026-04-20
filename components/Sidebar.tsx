import React from 'react';
import { Phone, User, Users, Activity, Keyboard, Send } from 'lucide-react';

interface SidebarProps {
  activeTarget: string;
  onTargetChange: (target: any) => void;
  isListening?: boolean;
  isPatientSpeaking?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTarget, onTargetChange, isListening, isPatientSpeaking }) => {
  const items = [
    { 
        id: 'CALL', 
        icon: Phone, 
        label: 'APPEL',
        baseColor: 'indigo', 
        borderClass: 'border-indigo-500/30',
        bgClass: 'bg-indigo-500/10',
        textClass: 'text-indigo-400',
        hoverBorder: 'group-hover:border-indigo-400',
        activeBg: 'bg-indigo-500/20',
        activeBorder: 'border-indigo-400',
        shadow: 'shadow-[0_0_20px_rgba(99,102,241,0.5)]'
    },
    { 
        id: 'PATIENT', 
        icon: User, 
        label: 'PATIENT',
        baseColor: 'emerald', 
        borderClass: 'border-emerald-500/30',
        bgClass: 'bg-emerald-500/10',
        textClass: 'text-emerald-400',
        hoverBorder: 'group-hover:border-emerald-400',
        activeBg: 'bg-emerald-500/20',
        activeBorder: 'border-emerald-400',
        shadow: 'shadow-[0_0_20px_rgba(16,185,129,0.5)]'
    },
    { 
        id: 'FAMILY', 
        icon: Users, 
        label: 'FAMILLE',
        baseColor: 'amber', 
        borderClass: 'border-amber-500/30',
        bgClass: 'bg-amber-500/10',
        textClass: 'text-amber-400',
        hoverBorder: 'group-hover:border-amber-400',
        activeBg: 'bg-amber-500/20',
        activeBorder: 'border-amber-400',
        shadow: 'shadow-[0_0_20px_rgba(245,158,11,0.5)]'
    },
    { 
        id: 'AS', 
        icon: Activity, 
        label: 'A.S.',
        baseColor: 'fuchsia',
        borderClass: 'border-fuchsia-500/30',
        bgClass: 'bg-fuchsia-500/10',
        textClass: 'text-fuchsia-400',
        hoverBorder: 'group-hover:border-fuchsia-400',
        activeBg: 'bg-fuchsia-500/20',
        activeBorder: 'border-fuchsia-400',
        shadow: 'shadow-[0_0_20px_rgba(217,70,239,0.5)]'
    },
    { 
        id: 'DOCTOR', 
        icon: Activity, 
        label: 'DR.',
        baseColor: 'blue',
        borderClass: 'border-blue-500/30',
        bgClass: 'bg-blue-500/10',
        textClass: 'text-blue-400',
        hoverBorder: 'group-hover:border-blue-400',
        activeBg: 'bg-blue-500/20',
        activeBorder: 'border-blue-400',
        shadow: 'shadow-[0_0_20px_rgba(59,130,246,0.5)]'
    },
    { 
        id: 'KEYBOARD', 
        icon: Keyboard, 
        label: 'CLAVIER',
        baseColor: 'slate', 
        borderClass: 'border-slate-500/40',
        bgClass: 'bg-slate-500/10',
        textClass: 'text-slate-300',
        hoverBorder: 'group-hover:border-slate-400',
        activeBg: 'bg-slate-500/30',
        activeBorder: 'border-slate-400',
        shadow: 'shadow-[0_0_20px_rgba(148,163,184,0.5)]'
    },
    { 
        id: 'TRANSM', 
        icon: Send, 
        label: 'TRANSM.',
        baseColor: 'rose', 
        borderClass: 'border-rose-500/30',
        bgClass: 'bg-rose-500/10',
        textClass: 'text-rose-400',
        hoverBorder: 'group-hover:border-rose-400',
        activeBg: 'bg-rose-500/20',
        activeBorder: 'border-rose-400',
        shadow: 'shadow-[0_0_20px_rgba(244,63,94,0.5)]'
    },
  ];

  return (
    <div className="w-24 flex flex-col items-center justify-center gap-6 z-50">
      {items.map((item) => {
        const isActive = activeTarget === item.id;
        
        let containerClasses = `p-3.5 rounded-full border backdrop-blur-md transition-all duration-300 relative pointer-events-auto shadow-lg `;
        
        if (item.id === 'PATIENT' && isListening) {
            containerClasses += 'bg-red-500/20 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.7)] text-red-400 scale-110';
        } else if (item.id === 'PATIENT' && isPatientSpeaking) {
            containerClasses += 'animate-pulse bg-blue-500/20 border-blue-400 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.6)] scale-110';
        } else if (isActive) {
            containerClasses += `${item.activeBg} ${item.activeBorder} ${item.textClass} ${item.shadow} scale-110`;
        } else {
            containerClasses += `${item.bgClass} ${item.borderClass} text-slate-400 ${item.hoverBorder} hover:scale-110 group-hover:bg-opacity-20`;
        }

        return (
          <button
            key={item.id}
            onClick={() => onTargetChange(item.id)}
            className={`flex flex-col items-center gap-2 transition-all group w-16`}
            title={item.label}
          >
            <div className={containerClasses}>
              {item.id === 'PATIENT' && isListening && (
                <div className="absolute -top-1 -right-1 flex items-center gap-0.5 h-4 px-1.5 bg-red-500 rounded-full shadow-md">
                  <div className="w-0.5 h-1.5 bg-white animate-wave" style={{ animationDelay: '0s' }}></div>
                  <div className="w-0.5 h-2 bg-white animate-wave" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-0.5 h-1.5 bg-white animate-wave" style={{ animationDelay: '0.4s' }}></div>
                </div>
              )}
              {['PATIENT', 'FAMILY', 'DOCTOR', 'AS'].includes(item.id) && isActive && !isListening && (
                <div className="absolute -top-1 -right-1 flex items-center gap-0.5 h-3.5 px-1.5 bg-white rounded-full shadow-md">
                  <div className="w-0.5 h-1 bg-black animate-wave" style={{ animationDelay: '0s' }}></div>
                  <div className="w-0.5 h-1.5 bg-black animate-wave" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-0.5 h-1 bg-black animate-wave" style={{ animationDelay: '0.4s' }}></div>
                </div>
              )}
              <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            </div>
            <span className={`text-[9px] font-black font-display tracking-widest uppercase transition-colors drop-shadow-md ${isActive ? item.textClass : 'text-slate-500 group-hover:text-slate-300'}`}>
                {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default Sidebar;
