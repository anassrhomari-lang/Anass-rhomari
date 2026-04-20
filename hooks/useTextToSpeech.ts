import { useCallback, useRef, useState } from 'react';
import { Language, Vitals } from '../types';
import { generateNativeAudio } from '../services/geminiService';

export const useTextToSpeech = (language: Language) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(async (
    text: string, 
    gender: string = 'Male', 
    vitals?: Vitals, 
    emotionalState?: string, 
    painScore?: number, 
    voiceParams?: { rate?: number; volume?: number; breathiness?: number; pause_frequency?: string; },
    diagnosis?: string,
    visualCondition?: string
  ) => {
    if (!text) return;
    
    // Stop any current playback
    stop();
    setIsSpeaking(true);

    try {
      // Determine voice based on gender
      const voiceName = gender.toLowerCase().includes('f') || gender.toLowerCase().includes('femme') ? 'Kore' : 'Charon';
      
      const audioB64 = await generateNativeAudio(
        text,
        language,
        {
          diagnosis,
          vitals,
          visualCondition,
          emotionalState: emotionalState || (painScore && painScore > 7 ? 'In extreme pain' : undefined)
        },
        voiceName,
        voiceParams
      );

      if (audioB64) {
        const audio = new Audio(`data:audio/wav;base64,${audioB64}`);
        currentAudioRef.current = audio;
        
        audio.onended = () => {
          setIsSpeaking(false);
          currentAudioRef.current = null;
        };
        
        audio.onerror = () => {
          setIsSpeaking(false);
          currentAudioRef.current = null;
        };

        await audio.play();
      } else {
        setIsSpeaking(false);
        console.warn("TTS fallback: No audio generated from Gemini.");
      }
    } catch (error) {
      console.error("Gemini TTS Error:", error);
      setIsSpeaking(false);
    }
  }, [language, stop]);

  return { speak, cancel: stop, isSpeaking };
};
