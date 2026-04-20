
import React from 'react';
import { motion } from 'motion/react';
import { X, ShieldCheck, Lock, Database } from 'lucide-react';

interface PrivacyModalProps {
  onClose: () => void;
}

const PrivacyModal: React.FC<PrivacyModalProps> = ({ onClose }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-clinical-bg border border-white/10 w-full max-w-2xl p-8 relative shadow-[0_0_50px_rgba(0,0,0,0.5)]"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-clinical-teal"></div>
        
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-600 hover:text-white transition-colors">
          <X size={24} />
        </button>

        <div className="flex items-center gap-4 mb-8 border-b border-white/5 pb-6">
          <div className="p-4 bg-clinical-teal/10 border border-clinical-teal/20">
            <ShieldCheck size={32} className="text-clinical-teal" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white font-mono uppercase tracking-[0.2em]">Protocole de Confidentialité</h2>
            <div className="text-[10px] text-clinical-teal/70 font-mono mt-1 tracking-widest">PROTECTION DES DONNÉES & ÉTHIQUE</div>
          </div>
        </div>

        <div className="space-y-8 text-sm text-slate-400 font-mono leading-relaxed">
          <section>
            <h3 className="text-clinical-teal font-black uppercase mb-3 flex items-center gap-3 text-[11px] tracking-widest">
                <Database size={16}/> 01. Stockage & Persistence Locale
            </h3>
            <p className="pl-7 border-l border-white/5">
                NurseAcademy fonctionne principalement comme une simulation côté client. 
                L'historique des simulations, les journaux de session et les clés de configuration sont conservés dans le 
                <code className="text-clinical-teal bg-clinical-teal/5 px-1">localStorage</code> de votre navigateur. Aucune donnée personnelle identifiable (PII) n'est transmise à 
                des serveurs externes, à l'exception du moteur génératif.
            </p>
          </section>

          <section>
            <h3 className="text-clinical-teal font-black uppercase mb-3 flex items-center gap-3 text-[11px] tracking-widest">
                <Lock size={16}/> 02. Traitement par IA (Google Gemini)
            </h3>
            <p className="pl-7 border-l border-white/5">
                Les scénarios cliniques et les interventions sont traités via l'API Google Gemini. 
                Bien que les données soient anonymisées (pas d'identifiants réels de patients), 
                les interactions sont régies par la politique de confidentialité de Google Cloud AI.
            </p>
          </section>

          <section>
            <h3 className="text-clinical-red font-black uppercase mb-3 text-[11px] tracking-widest">
                03. Clause de Non-Responsabilité Clinique
            </h3>
            <div className="p-5 bg-clinical-red/5 border border-clinical-red/20">
                <p className="text-clinical-red text-[10px] font-black uppercase tracking-widest leading-normal">
                    SIMULATION À BUT ÉDUCATIF UNIQUEMENT. NE PAS UTILISER POUR LA PRISE DE DÉCISION CLINIQUE RÉELLE. 
                    LA PHYSIOLOGIE SIMULÉE PEUT NE PAS REFLÉTER LA VARIABILITÉ INDIVIDUELLE DES PATIENTS.
                </p>
            </div>
          </section>
        </div>

        <div className="mt-10 pt-6 border-t border-white/5 flex justify-end">
            <button 
              onClick={onClose} 
              className="px-8 py-3 bg-white/5 hover:bg-clinical-teal hover:text-black text-clinical-teal font-black font-mono text-[10px] uppercase tracking-[0.3em] transition-all border border-white/10"
            >
                Accepter
            </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PrivacyModal;
