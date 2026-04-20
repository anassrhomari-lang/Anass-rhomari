import React, { useEffect, useState, useRef, memo } from 'react';
import { Vitals } from '../types';
import { Heart, Wind, Thermometer, Droplets, Volume2, VolumeX } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';

interface MonitorProps {
  vitals: Vitals;
  isConnected: boolean;
}

const POINTS_VISIBLE = 100; // Number of points on screen
const UPDATE_MS = 40; // Refresh rate

const Monitor: React.FC<MonitorProps> = memo(({ vitals, isConnected }) => {
  // Initialize with flat line (50 is baseline)
  const [ecgData, setEcgData] = useState<any[]>(Array(POINTS_VISIBLE).fill({ val: 50 }));
  const [spo2Data, setSpo2Data] = useState<any[]>(Array(POINTS_VISIBLE).fill({ val: 50 }));
  const [isMuted, setIsMuted] = useState(false);
  
  // Audio Context Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextBeepTimeRef = useRef<number>(0);
  const oscillatorRef = useRef<OscillatorNode | null>(null); 
  
  // Waveform Generation Refs
  const phaseRef = useRef(0); // Position in the cardiac cycle (0 to 1)

  // OPTIMIZATION: Use Ref to hold latest vitals to avoid restarting intervals on prop change
  const vitalsRef = useRef(vitals);
  useEffect(() => {
      vitalsRef.current = vitals;
  }, [vitals]);

  // Initialize Audio Context
  useEffect(() => {
    if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return () => {
        if (audioCtxRef.current) {
            audioCtxRef.current.close();
            audioCtxRef.current = null;
        }
    };
  }, []);

  // --- AUDIO LOGIC ---
  useEffect(() => {
    if (!isConnected || isMuted || !audioCtxRef.current) {
        if (oscillatorRef.current) {
            oscillatorRef.current.stop();
            oscillatorRef.current.disconnect();
            oscillatorRef.current = null;
        }
        return;
    }

    if (audioCtxRef.current.state === 'suspended') return;

    // Rhythmic Beep Logic & Flatline
    const ctx = audioCtxRef.current;
    
    const scheduleBeep = () => {
        const currentVitals = vitalsRef.current;
        if (!ctx || isMuted || ctx.state === 'suspended') return;

        // Handle Flatline Audio (Asystole)
        if (currentVitals.hr === 0) {
            if (!oscillatorRef.current) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(800, ctx.currentTime);
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                oscillatorRef.current = osc;
            }
            return;
        } else {
            // Stop continuous sound if heart restarts
            if (oscillatorRef.current) {
                oscillatorRef.current.stop();
                oscillatorRef.current.disconnect();
                oscillatorRef.current = null;
            }
        }

        // Normal Beeps
        const intervalSeconds = 60 / (currentVitals.hr || 60);
        const currentTime = ctx.currentTime;
        
        if (nextBeepTimeRef.current < currentTime) {
            nextBeepTimeRef.current = currentTime;
        }

        while (nextBeepTimeRef.current < currentTime + 0.5) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            let frequency = 800;
            if (currentVitals.spo2 < 90) frequency = 600;
            if (currentVitals.spo2 < 80) frequency = 400;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(frequency, nextBeepTimeRef.current);
            
            gain.gain.setValueAtTime(0, nextBeepTimeRef.current);
            gain.gain.linearRampToValueAtTime(0.15, nextBeepTimeRef.current + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, nextBeepTimeRef.current + 0.15);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(nextBeepTimeRef.current);
            osc.stop(nextBeepTimeRef.current + 0.2);

            nextBeepTimeRef.current += intervalSeconds;
        }
    };

    const timer = setInterval(scheduleBeep, 200);
    return () => clearInterval(timer);

  }, [isConnected, isMuted]); // vitals removed from dependency

  // --- WAVEFORM GENERATION LOGIC ---
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
        const currentVitals = vitalsRef.current;
        
        setEcgData(prevEcg => {
            const currentHr = currentVitals.hr;
            let newVal = 50; // Baseline

            if (currentHr === 0) {
                // Asystole: Flat line with tiny noise
                newVal = 50 + (Math.random() * 2 - 1);
            } else if (currentHr > 160) {
                // VTach / Fibrillation simulation: Fast sine waves
                phaseRef.current += 0.2;
                newVal = 50 + Math.sin(phaseRef.current * 10) * 25 + (Math.random() * 5);
            } else {
                // Normal Sinus Rhythm (P-QRS-T)
                const step = (currentHr / 60) * (UPDATE_MS / 1000);
                phaseRef.current = (phaseRef.current + step) % 1;
                const p = phaseRef.current;

                // Generate P-QRS-T shape
                if (p > 0.10 && p < 0.18) { // P Wave
                    newVal = 50 + Math.sin((p - 0.10) / 0.08 * Math.PI) * 5; 
                } else if (p > 0.18 && p < 0.20) { // PR Segment
                    newVal = 50;
                } else if (p > 0.20 && p < 0.22) { // Q Wave
                    newVal = 50 - 5;
                } else if (p >= 0.22 && p < 0.26) { // R Wave
                    newVal = 50 + 60 * Math.sin((p - 0.22) / 0.04 * Math.PI); 
                } else if (p >= 0.26 && p < 0.28) { // S Wave
                    newVal = 50 - 10;
                } else if (p > 0.28 && p < 0.35) { // ST Segment
                    newVal = 50;
                } else if (p > 0.35 && p < 0.55) { // T Wave
                    newVal = 50 + Math.sin((p - 0.35) / 0.20 * Math.PI) * 12;
                } else {
                    newVal = 50 + (Math.random() * 1.5 - 0.75); // Baseline noise
                }
            }

            // Shift and append (Optimize: consider circular buffer in future if perf issue)
            const newArray = prevEcg.slice(1);
            newArray.push({ val: newVal });
            return newArray;
        });

        // Update SpO2 (Smoother wave, lagging slightly)
        setSpo2Data(prevSpo2 => {
            let newVal = 50;
            if (currentVitals.hr === 0) {
                newVal = 50 + (Math.random() * 1 - 0.5);
            } else if (currentVitals.hr > 160) {
                newVal = 50 + Math.sin(phaseRef.current * 10 - 1) * 15;
            } else {
                // Simple dicrotic notch wave
                let p = (phaseRef.current - 0.2); 
                if (p < 0) p += 1;
                
                if (p < 0.3) {
                     newVal = 50 + Math.sin(p / 0.3 * (Math.PI / 2)) * 30;
                } else {
                     newVal = 50 + Math.cos((p - 0.3) / 0.7 * (Math.PI / 2)) * 30;
                }
            }
            const newArray = prevSpo2.slice(1);
            newArray.push({ val: newVal });
            return newArray;
        });

    }, UPDATE_MS);

    return () => clearInterval(interval);
  }, [isConnected]); // vitals removed from dependency

  const toggleMute = () => {
    // Ensure Audio Context is active on user interaction
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().then(() => {
            setIsMuted(!isMuted);
        });
    } else {
        setIsMuted(!isMuted);
    }
  };

  if (!isConnected) {
    return (
      <div className="h-full w-full bg-clinical-bg flex flex-col items-center justify-center relative overflow-hidden group border border-white/5">
        <div className="text-slate-800 font-mono text-4xl animate-pulse tracking-[0.5em] font-bold opacity-50 z-20">NO SIGNAL</div>
        <div className="text-slate-700 font-mono text-[10px] mt-4 z-20 tracking-widest uppercase mb-8">Check Sensors / Awaiting Input</div>
        
        <button 
          onClick={() => (window as any).handleAppAction?.('monitor', 'ACTIVER LE MONITORING')}
          className="z-30 px-8 py-4 bg-clinical-teal text-black font-black font-mono uppercase tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_30px_rgba(0,245,212,0.2)] rounded-lg"
        >
          ACTIVER LE MONITORING
        </button>

        <div className="scanline-overlay"></div>
        <div className="crt-vignette"></div>
        <div className="absolute inset-0 z-0 opacity-10" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
        }}></div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-clinical-bg p-4 md:p-6 flex gap-6 md:gap-8 relative overflow-hidden font-mono border border-white/5 shadow-2xl z-10">
      <div className="scanline-overlay"></div>
      <div className="crt-vignette"></div>
      
      <button 
        onClick={toggleMute}
        className="absolute top-4 right-4 z-30 text-slate-600 hover:text-clinical-teal transition-all p-2 bg-black/20 rounded-full border border-white/5"
        title="Toggle Sound"
      >
        {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} className={vitals.hr === 0 || vitals.hr > 120 || vitals.spo2 < 90 ? "text-clinical-red animate-pulse" : ""} />}
      </button>

      <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
          zIndex: 0
      }}></div>

      {/* MAIN COLUMN: WAVEFORMS AND VITALS */}
      <div className="flex-1 flex flex-col relative z-10 h-full">
         {/* ECG Section */}
         <div className="flex-1 relative mb-4 min-h-0">
            <div className="absolute top-0 left-0 text-clinical-teal text-[10px] font-bold tracking-widest opacity-80 flex items-center gap-2">
                <span className="bg-clinical-teal/10 px-1 border border-clinical-teal/20">II</span>
                <span className="text-[8px] opacity-50">1.0 mV/cm</span>
            </div>
            <ResponsiveContainer width="100%" height="100%" minHeight={10}>
                <LineChart data={ecgData}>
                    <YAxis domain={[0, 120]} hide />
                    <Line 
                        type="monotone" 
                        dataKey="val" 
                        stroke={vitals.hr === 0 ? "var(--color-clinical-red)" : "var(--color-clinical-teal)"}
                        strokeWidth={2.5} 
                        dot={false} 
                        isAnimationActive={false} 
                        style={{ filter: vitals.hr === 0 ? 'drop-shadow(0 0 8px #ff4d4d)' : 'drop-shadow(0 0 8px #00f5d4)' }}
                    />
                </LineChart>
            </ResponsiveContainer>
         </div>

         {/* SpO2 Section */}
         <div className="flex-1 relative mb-4 min-h-0">
            <div className="absolute top-0 left-0 text-clinical-blue text-[10px] font-bold tracking-widest opacity-80 flex items-center gap-2">
                <span className="bg-clinical-blue/10 px-1 border border-clinical-blue/20">PLETH</span>
            </div>
            <ResponsiveContainer width="100%" height="100%" minHeight={10}>
                <LineChart data={spo2Data}>
                    <YAxis domain={[0, 100]} hide />
                    <Line 
                        type="monotone" 
                        dataKey="val" 
                        stroke="var(--color-clinical-blue)" 
                        strokeWidth={2.5} 
                        dot={false} 
                        isAnimationActive={false} 
                        style={{ filter: 'drop-shadow(0 0 8px #00d2ff)' }}
                    />
                </LineChart>
            </ResponsiveContainer>
         </div>

         {/* VITALS GRID */}
         <div className="h-24 grid grid-cols-6 gap-4 border-t border-white/10 pt-4 mt-auto">
             
             {/* HR */}
             <div className={`col-span-1 flex flex-col justify-end group ${(vitals.hr > 120 || vitals.hr < 40) ? 'animate-pulse' : ''} border-r border-white/5 pr-4`}>
                <div className="flex items-center gap-1 text-[9px] text-clinical-teal font-bold tracking-widest opacity-70 group-hover:opacity-100 transition-opacity uppercase mb-1">
                    <Heart size={10} className={vitals.hr > 0 ? "animate-pulse" : ""} /> HR <span className="text-[7px] opacity-40">BPM</span>
                </div>
                <span className={`text-4xl lg:text-5xl font-black leading-none tracking-tighter text-glow-teal ${vitals.hr === 0 ? 'text-clinical-red text-glow-red' : 'text-clinical-teal'}`}>
                    {vitals.hr}
                </span>
             </div>

             {/* SPO2 */}
             <div className={`col-span-1 flex flex-col justify-end group ${vitals.spo2 < 90 ? 'animate-pulse' : ''} border-r border-white/5 pr-4`}>
                <div className="flex items-center gap-1 text-[9px] text-clinical-blue font-bold tracking-widest opacity-70 group-hover:opacity-100 transition-opacity uppercase mb-1">
                    <Droplets size={10} /> SpO2 <span className="text-[7px] opacity-40">%</span>
                </div>
                <span className={`text-3xl lg:text-4xl font-black leading-none tracking-tighter text-glow-blue ${vitals.spo2 < 85 ? 'text-clinical-red text-glow-red' : 'text-clinical-blue'}`}>
                    {vitals.spo2}
                </span>
             </div>

             {/* NIBP */}
             <div className={`col-span-2 flex flex-col justify-end group ${vitals.sbp < 80 ? 'animate-pulse' : ''} border-r border-white/5 pr-4`}>
                <div className="flex items-center gap-1 text-[9px] text-clinical-red font-bold tracking-widest opacity-70 group-hover:opacity-100 transition-opacity uppercase mb-1">
                    NIBP <span className="text-[7px] opacity-40">mmHg</span> <span className="ml-auto text-[7px] text-clinical-red/60 uppercase">MAP: {vitals.map || Math.round((vitals.sbp + 2*vitals.dbp)/3)}</span>
                </div>
                <div className="text-3xl lg:text-4xl font-black text-clinical-red leading-none tracking-tighter text-glow-red flex items-baseline gap-1">
                    {vitals.sbp}<span className="text-xl opacity-40 font-light">/</span>{vitals.dbp}
                </div>
             </div>

             {/* RR */}
             <div className="col-span-1 flex flex-col justify-end border-r border-white/5 pr-4">
                <div className="flex items-center gap-1 text-[9px] text-clinical-amber font-bold tracking-widest opacity-70 uppercase mb-1">
                    <Wind size={10}/> RR
                </div>
                <span className="text-2xl lg:text-3xl font-black text-clinical-amber leading-none text-glow-amber">{vitals.rr}</span>
             </div>

             {/* TEMP & OTHERS */}
             <div className="col-span-1 grid grid-rows-2 text-right">
                 <div className="flex flex-col justify-end">
                     <div className="text-[8px] text-white/50 font-bold tracking-widest uppercase flex items-center justify-end gap-1">
                         <Thermometer size={8} className="text-clinical-teal"/> Temp &deg;C
                     </div>
                     <span className="text-lg font-black text-white leading-none">{vitals.temp.toFixed(1)}</span>
                 </div>
                 <div className="flex flex-col justify-end mt-1">
                     <div className="text-[8px] text-white/50 font-bold tracking-widest uppercase">
                         EtCO2
                     </div>
                     <span className="text-lg font-black text-clinical-amber leading-none">{vitals.etco2 || '--'}</span>
                 </div>
             </div>

         </div>

         <div className="h-6 flex items-center text-[8px] text-slate-600 font-bold tracking-[0.3em] gap-8 uppercase border-t border-white/5 mt-4 pt-2">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-clinical-teal animate-pulse"></div>
                <span>Filter: Diagnostic</span>
             </div>
             <span>Sweep: 25 mm/s</span>
             <span className="ml-auto flex items-center gap-2">
                <span className="opacity-50">System Status:</span>
                <span className="text-clinical-teal">Optimal</span>
             </span>
         </div>
      </div>
    </div>
  );
});

export default Monitor;