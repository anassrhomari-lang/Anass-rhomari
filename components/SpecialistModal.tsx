
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Phone, Wifi, Battery, ChevronLeft, Search } from 'lucide-react';

interface SpecialistModalProps {
  onClose: () => void;
  onRequest: (specialty: string) => void;
}

const SPECIALTIES = [
  { id: 'cardiologist', name: 'Cardiologue', status: 'Disponible', color: 'bg-green-500', iconColor: 'text-rose-500' },
  { id: 'resuscitator', name: 'Réanimateur', status: 'En garde', color: 'bg-green-500', iconColor: 'text-orange-500' },
  { id: 'neurologist', name: 'Neurologue', status: 'Occupé - Beeper', color: 'bg-yellow-500', iconColor: 'text-purple-500' },
  { id: 'toxicologist', name: 'Toxicologue', status: 'Disponible', color: 'bg-green-500', iconColor: 'text-emerald-500' },
  { id: 'surgeon', name: 'Chirurgien', status: 'Bloc opératoire', color: 'bg-red-500', iconColor: 'text-blue-500' },
];

const SpecialistModal: React.FC<SpecialistModalProps> = ({ onClose, onRequest }) => {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    updateTime();
    const int = setInterval(updateTime, 10000);
    return () => clearInterval(int);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="fixed left-28 bottom-8 z-[100] w-[320px] h-[650px] bg-black rounded-[3rem] border-8 border-gray-900 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col font-sans"
    >
      {/* iOS Top Status Bar */}
      <div className="relative pt-2 px-5 pb-1 flex justify-between items-center text-white text-xs font-medium z-10">
          <span>{time}</span>
          {/* Dynamic Island / Notch */}
          <div className="absolute top-1 left-1/2 -translate-x-1/2 w-24 h-6 bg-black rounded-full border border-gray-800 pointer-events-none"></div>
          <div className="flex items-center gap-1.5">
              <Wifi size={12} />
              <Battery size={14} />
          </div>
      </div>

      <div className="flex-1 bg-[#0c0f1c] mt-2 rounded-[2.5rem] flex flex-col overflow-hidden relative">
          
          {/* Header */}
          <div className="pt-8 px-5 pb-3">
              <button onClick={onClose} className="flex items-center text-blue-400 -ml-2 mb-4 hover:opacity-80 transition-opacity">
                  <ChevronLeft size={20} />
                  <span className="text-sm">Retour</span>
              </button>
              <h1 className="text-2xl font-bold text-white mb-4 tracking-tight">Appeler</h1>

              <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                      type="text" 
                      placeholder="Rechercher..." 
                      className="w-full bg-[#1c1f2e] text-white rounded-lg py-2 pl-9 pr-4 text-sm placeholder-gray-500 focus:outline-none"
                  />
              </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-6 custom-scrollbar">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3 mt-2">Spécialistes de garde</h2>
              
              <div className="space-y-4">
                  {SPECIALTIES.map((spec) => (
                      <div key={spec.id} className="flex items-center justify-between group">
                          <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-gray-800 text-lg font-bold ${spec.iconColor}`}>
                                  {spec.name.charAt(0)}
                              </div>
                              <div>
                                  <div className="text-sm font-semibold text-white">{spec.name}</div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                      <div className={`w-1.5 h-1.5 rounded-full ${spec.color}`}></div>
                                      <span className="text-xs text-gray-400">{spec.status}</span>
                                  </div>
                              </div>
                          </div>
                          <button 
                              onClick={() => {
                                  onRequest(`CONSULT: Avis ${spec.name} demandé.`);
                                  onClose();
                              }}
                              className="w-8 h-8 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center hover:bg-green-500 hover:text-white transition-all transform group-hover:scale-110 active:scale-95"
                          >
                              <Phone size={14} fill="currentColor" />
                          </button>
                      </div>
                  ))}
              </div>
          </div>
      </div>
    </motion.div>
  );
};

export default SpecialistModal;
