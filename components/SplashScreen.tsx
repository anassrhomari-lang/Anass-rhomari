import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [showLight, setShowLight] = useState(false);
  const [showLogo, setShowLogo] = useState(false);

  useEffect(() => {
    // Sequence timing
    const lightTimer = setTimeout(() => setShowLight(true), 1500);
    const logoTimer = setTimeout(() => setShowLogo(true), 2500);
    const completeTimer = setTimeout(onComplete, 6500);

    // Audio - Heart monitor beep
    // We attempt to play a simple beep pattern
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const playBeep = (time: number) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1000, time);
      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(0.1, time + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);

      oscillator.start(time);
      oscillator.stop(time + 0.2);
    };

    let beepInterval: any;
    const startAudio = () => {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        let nextBeep = audioCtx.currentTime + 1;
        beepInterval = setInterval(() => {
            playBeep(audioCtx.currentTime);
        }, 1200);
    };

    // User interaction is usually required to start audio, but we can try
    startAudio();

    return () => {
      clearTimeout(lightTimer);
      clearTimeout(logoTimer);
      clearTimeout(completeTimer);
      clearInterval(beepInterval);
      audioCtx.close();
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-black z-[1000] flex items-center justify-center overflow-hidden">
      <div className="scanline-overlay"></div>
      
      {/* Dim Light Effect */}
      <AnimatePresence>
        {showLight && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 3, ease: "easeOut" }}
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.05)_0%,transparent_70%)]"
          />
        )}
      </AnimatePresence>

      {/* Logo Section */}
      <div className="relative z-10 flex flex-col items-center">
        <AnimatePresence>
          {showLogo && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 2, ease: "easeInOut" }}
              className="flex flex-col items-center gap-4"
            >
              <div className="relative">
                <Activity size={64} className="text-clinical-teal drop-shadow-[0_0_15px_rgba(45,212,191,0.5)]" />
                <motion.div 
                    animate={{ 
                        opacity: [0, 0.5, 0],
                        scale: [1, 1.2, 1]
                    }}
                    transition={{ 
                        duration: 1.2, 
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                    className="absolute inset-0 bg-clinical-teal/20 blur-xl rounded-full"
                />
              </div>
              
              <h1 className="text-4xl md:text-6xl font-black font-display tracking-[0.4em] text-white uppercase text-glow-teal ml-4">
                NurseAcademy
              </h1>
              
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ delay: 1, duration: 1.5 }}
                className="h-px bg-gradient-to-r from-transparent via-clinical-teal/50 to-transparent mt-4"
              />
              
              <div className="mt-6 text-[10px] text-clinical-teal font-mono tracking-[0.5em] font-black opacity-50 uppercase">
                Clinical Simulation Platform // v4.0
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Ambient noise simulation */}
      <div className="absolute inset-0 pointer-events-none bg-noise opacity-[0.03]"></div>
    </div>
  );
};

export default SplashScreen;
