import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { Language } from '../types';

interface VoiceCommsProps {
  language: Language;
  onTranscript: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  disabled?: boolean;
  isListening?: boolean;
  iconOnly?: boolean;
}

const VoiceComms: React.FC<VoiceCommsProps> = ({ language, onTranscript, onFinalTranscript, disabled, isListening: isListeningProp, iconOnly }) => {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef(false); // Track intended state
  
  // Sync with prop
  useEffect(() => {
    if (isListeningProp !== undefined) {
      if (isListeningProp && !isListening) {
        shouldListenRef.current = true;
        try { recognitionRef.current?.start(); } catch(e) {}
      } else if (!isListeningProp && isListening) {
        shouldListenRef.current = false;
        try { recognitionRef.current?.stop(); } catch(e) {}
      }
    }
  }, [isListeningProp, isListening]);
  
  // Use a ref for the callback to prevent restarting effect when parent re-renders
  const onTranscriptRef = useRef(onTranscript);
  const onFinalTranscriptRef = useRef(onFinalTranscript);
  
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onFinalTranscriptRef.current = onFinalTranscript;
  }, [onTranscript, onFinalTranscript]);

  useEffect(() => {
    // Initialize Speech Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true; // KEEP LISTENING
      recognition.interimResults = true; // Show results as we speak
      
      const langMap: Record<Language, string> = {
        'fr': 'fr-FR',
        'en': 'en-US',
        'es': 'es-ES',
        'ar': 'ar-SA'
      };
      recognition.lang = langMap[language];

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript && onFinalTranscriptRef.current) {
          onFinalTranscriptRef.current(finalTranscript);
        }

        // With continuous=true, we get a list of results. We want to join them.
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result) => result.transcript)
          .join('');
        
        if (onTranscriptRef.current) {
            onTranscriptRef.current(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        // Filter out benign errors like 'aborted' which happens on stop/restart or re-renders
        if (event.error === 'not-allowed') {
          setError("Micro Refusé");
          shouldListenRef.current = false;
          setIsListening(false);
        } else if (event.error === 'no-speech') {
           // Ignore
        } else if (event.error === 'aborted') {
           // Ignore aborted, usually happens during manual stop or component unmount
           if (!shouldListenRef.current) {
             setIsListening(false);
           }
        } else {
           console.error("Speech recognition error", event.error);
           if (shouldListenRef.current) {
             setError(event.error);
           }
        }
      };

      recognition.onend = () => {
        if (shouldListenRef.current) {
            // Safety delay to prevent rapid loops if browser kills it immediately
            setTimeout(() => {
                if (shouldListenRef.current && recognitionRef.current) {
                    try {
                        recognitionRef.current.start();
                    } catch (e) {
                        // console.warn("Failed to restart recognition", e);
                        shouldListenRef.current = false;
                        setIsListening(false);
                    }
                }
            }, 300);
        } else {
            setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
    } else {
      setError("Non Supporté");
    }

    return () => {
        // Cleanup: only abort if we are unmounting or language changing
        if (recognitionRef.current) {
            recognitionRef.current.abort(); 
        }
    };
  }, [language]); // Critical: Do NOT include onTranscript here

  const toggleListening = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!recognitionRef.current) return;

    if (isListening) {
      shouldListenRef.current = false;
      recognitionRef.current.stop();
    } else {
      shouldListenRef.current = true;
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Already started", err);
      }
    }
  };

  return (
    <div className="flex items-center">
      {error && error !== 'aborted' && (
        <div className="flex items-center gap-1 text-[10px] text-red-400 font-mono mr-2 animate-pulse whitespace-nowrap">
            <AlertCircle size={10} />
            <span>{error}</span>
        </div>
      )}
      
      <button
        onClick={toggleListening}
        disabled={disabled || (!!error && error !== 'Error' && error !== 'aborted')}
        type="button"
        className={`
          relative flex items-center justify-center gap-3 transition-all
          ${iconOnly ? 'p-2 rounded-full' : 'px-6 h-full border font-mono text-[10px] font-black uppercase tracking-[0.2em]'}
          ${isListening 
            ? 'bg-clinical-red text-white border-clinical-red shadow-[0_0_20px_rgba(255,59,48,0.4)] animate-pulse' 
            : iconOnly ? 'text-slate-500 hover:text-clinical-teal hover:bg-white/5' : 'bg-white/5 border-white/10 text-clinical-teal hover:border-clinical-teal/50'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        title={isListening ? "Arrêter le micro" : "Activer le micro"}
      >
        {isListening ? (
          <>
            <MicOff size={iconOnly ? 20 : 18} />
            {!iconOnly && <span className="hidden md:inline">Arrêter Vocal</span>}
          </>
        ) : (
          <>
            <Mic size={iconOnly ? 20 : 18} />
            {!iconOnly && <span className="hidden md:inline">Contrôle Vocal</span>}
          </>
        )}
      </button>
    </div>
  );
};

export default VoiceComms;