
import React, { useEffect, useRef, useState } from 'react';
import { HeartPulse, Mic, MicOff, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Language, PatientState } from '../types';
import { useLiveAudio } from '../hooks/useLiveAudio';
import { getApiKey } from '../services/geminiService';

interface VoiceInteractionPanelProps {
  language: Language;
  patientState: PatientState | null;
  messages: { role: 'user' | 'patient', text: string, timestamp: string }[];
  transcript: string;
  isProcessing: boolean;
  isPatientSpeaking: boolean;
}

export const VoiceInteractionPanel: React.FC<VoiceInteractionPanelProps> = ({
  language,
  patientState,
  messages,
  transcript,
  isProcessing,
  isPatientSpeaking
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // LIVE API State
  const [liveMessages, setLiveMessages] = useState<{ role: 'user' | 'patient', text: string, timestamp: string }[]>([]);
  const apiKey = getApiKey();
  
  const handleLiveTranscript = (role: 'user' | 'patient', text: string) => {
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      // Remove generic placeholders if they exist
      if(text.trim() === "..." || !text.trim()) return;
      setLiveMessages(prev => [...prev, { role, text, timestamp }]);
  };

  const { connect, disconnect, isConnected, isConnecting } = useLiveAudio(
      apiKey,
      patientState,
      language,
      handleLiveTranscript
  );

  const toggleLiveAPI = () => {
      if (isConnected) {
          disconnect();
          setLiveMessages([]);
      } else {
          connect();
      }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, transcript, liveMessages]);

  const displayMessages = isConnected ? liveMessages : messages;

  return (
    <div className="flex flex-col h-full bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-clinical-teal/20 rounded-lg">
            <HeartPulse className="text-clinical-teal" size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Interaction Patient</h3>
            <p className="text-[10px] text-slate-400 font-mono uppercase">{isConnected ? 'Mode Live ' : 'Mode Classique'}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
            {/* Live API Toggle */}
            <button 
                onClick={toggleLiveAPI}
                disabled={isConnecting}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[10px] uppercase font-black tracking-widest transition-all ${
                    isConnected 
                        ? 'bg-clinical-red/20 border-clinical-red text-clinical-red animate-pulse' 
                        : 'bg-clinical-teal/10 border-clinical-teal text-clinical-teal hover:bg-clinical-teal/20'
                } ${isConnecting ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
                {isConnecting ? (
                   <Loader2 size={12} className="animate-spin" />
                ) : isConnected ? (
                   <MicOff size={12} />
                ) : (
                   <Mic size={12} />
                )}
                <span>{isConnecting ? 'Connexion...' : isConnected ? 'Couper Live API' : 'Activer Live API'}</span>
            </button>

            {/* Status indicator (for classic mode) */}
            {!isConnected && (
              <div className="flex items-center gap-2">
                  {isProcessing && <div className="w-2 h-2 bg-clinical-teal rounded-full animate-ping" />}
                  <span className="text-[10px] font-mono text-slate-400 uppercase">
                      {isProcessing ? 'Analyse...' : isPatientSpeaking ? 'Le patient parle...' : 'En attente'}
                  </span>
              </div>
            )}
        </div>
      </div>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide"
      >
        <AnimatePresence initial={false}>
          {displayMessages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] group`}>
                <div className={`
                  p-4 rounded-2xl text-sm leading-relaxed shadow-lg
                  ${msg.role === 'user' 
                    ? 'bg-clinical-teal text-white rounded-tr-none' 
                    : 'bg-slate-800 text-slate-200 border border-white/5 rounded-tl-none'}
                `}>
                  {msg.text}
                </div>
                <div className={`text-[9px] font-mono mt-1 opacity-40 group-hover:opacity-100 transition-opacity ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp}
                </div>
              </div>
            </motion.div>
          ))}
          
          {/* Show mic transcript in classic mode */}
          {!isConnected && transcript && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-end"
            >
              <div className="max-w-[85%] p-4 rounded-2xl bg-clinical-teal/20 border border-clinical-teal/30 text-clinical-teal text-sm italic">
                {transcript}...
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Hint */}
      <div className="px-6 py-3 bg-white/5 border-t border-white/5 text-center">
        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">
            {isConnected 
                ? (language === 'fr' ? 'Parlez directement au patient' : 'Speak directly to the patient')
                : (language === 'fr' ? 'Utilisez le bouton PATIENT à gauche pour parler' : 'Use the PATIENT button on the left to speak')
            }
        </p>
      </div>
    </div>
  );
};
