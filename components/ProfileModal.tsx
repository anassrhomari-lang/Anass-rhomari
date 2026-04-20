
import React from 'react';
import { X, Trophy, History, FileText, UserCircle, Calendar, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { SavedGame } from '../types';

interface ProfileModalProps {
  onClose: () => void;
  history: SavedGame[];
  onOpenReport: (report: any) => void;
  userEmail?: string | null;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ onClose, history, onOpenReport, userEmail }) => {
  // Calculate Stats
  const gamesPlayed = history.length;
  const averageScore = gamesPlayed > 0 
    ? Math.round(history.reduce((acc, game) => acc + game.score, 0) / gamesPlayed) 
    : 0;
  
  const bestScore = gamesPlayed > 0 
    ? Math.max(...history.map(g => g.score)) 
    : 0;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-clinical-bg border border-white/10 w-full max-w-4xl h-[90vh] flex flex-col relative shadow-[0_0_50px_rgba(0,0,0,0.5)]"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-clinical-teal"></div>
        
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-600 hover:text-white transition-colors z-20">
          <X size={24} />
        </button>

        {/* Header */}
        <div className="p-8 border-b border-white/5 bg-black/20 flex flex-col md:flex-row gap-8 items-center">
            <div className="w-24 h-24 bg-clinical-teal/10 border border-clinical-teal/20 flex items-center justify-center relative overflow-hidden group">
                <UserCircle size={64} className="text-clinical-teal" />
                <div className="absolute inset-0 bg-clinical-teal/5 animate-pulse"></div>
            </div>
            <div className="text-center md:text-left space-y-2">
                <h2 className="text-3xl font-black font-mono uppercase tracking-[0.2em] text-white">Profil du Praticien</h2>
                <p className="text-clinical-teal font-mono text-xs tracking-widest uppercase opacity-70">{userEmail || 'Praticien Invité'}</p>
                <div className="flex gap-4 mt-4 justify-center md:justify-start">
                    <div className="flex items-center gap-3 bg-white/5 px-4 py-2 border border-white/5">
                        <Activity size={16} className="text-clinical-teal"/>
                        <div className="flex flex-col">
                            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Simulations</span>
                            <span className="text-xs font-black text-white font-mono">{gamesPlayed}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-white/5 px-4 py-2 border border-white/5">
                        <Trophy size={16} className="text-clinical-amber"/>
                        <div className="flex flex-col">
                            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Score Moyen</span>
                            <span className="text-xs font-black text-white font-mono">{averageScore}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-white/5 px-4 py-2 border border-white/5">
                        <Trophy size={16} className="text-clinical-blue"/>
                        <div className="flex flex-col">
                            <span className="text-[9px] text-slate-500 uppercase tracking-widest">Meilleur Score</span>
                            <span className="text-xs font-black text-white font-mono">{bestScore}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-8 custom-scrollbar">
            <h3 className="text-xs font-black text-white mb-6 flex items-center gap-3 border-b border-white/5 pb-3 uppercase tracking-widest">
                <History className="text-clinical-teal" size={18}/> Historique des Simulations
            </h3>

            {history.length === 0 ? (
                <div className="text-center py-24 text-slate-600 font-mono text-xs uppercase tracking-[0.3em] italic">
                    Aucun dossier clinique trouvé.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {history.slice().reverse().map((game) => (
                        <div key={game.id} className="bg-black/40 border border-white/5 p-6 flex flex-col md:flex-row justify-between items-center gap-6 hover:border-clinical-teal/30 transition-all group relative overflow-hidden">
                            <div className="flex items-center gap-6 w-full md:w-auto">
                                <div className={`w-16 h-16 flex flex-col items-center justify-center border ${
                                    game.score >= 80 ? 'bg-clinical-teal/5 border-clinical-teal/30 text-clinical-teal' :
                                    game.score >= 50 ? 'bg-clinical-amber/5 border-clinical-amber/30 text-clinical-amber' :
                                    'bg-clinical-red/5 border-clinical-red/30 text-clinical-red'
                                }`}>
                                    <span className="text-[9px] font-black uppercase tracking-tighter opacity-50">Score</span>
                                    <span className="text-xl font-black font-mono">{game.score}</span>
                                </div>
                                <div className="space-y-1">
                                    <h4 className="font-black text-white text-sm uppercase tracking-widest group-hover:text-clinical-teal transition-colors">{game.pathology}</h4>
                                    <div className="flex gap-4 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                                        <span className="flex items-center gap-1.5"><Calendar size={12}/> {new Date(game.timestamp).toLocaleDateString()}</span>
                                        <span className="flex items-center gap-1.5"><UserCircle size={12}/> {game.patientName}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <button 
                                onClick={() => onOpenReport(game.report)}
                                className="w-full md:w-auto px-6 py-3 bg-white/5 hover:bg-clinical-teal hover:text-black text-clinical-teal border border-white/10 hover:border-clinical-teal transition-all text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3"
                            >
                                <FileText size={16} /> Rapport d'Analyse
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ProfileModal;
