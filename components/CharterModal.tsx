
import React, { useState } from 'react';
import { X, BookOpen, Activity, MessageSquare, Zap, ClipboardCheck, ChevronRight, ChevronLeft, Monitor, Syringe, Users, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CharterModalProps {
  onClose: () => void;
}

const CharterModal: React.FC<CharterModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState(0);

  const sections = [
    {
      title: "L'Écosystème NurseAcademy",
      icon: <BookOpen className="text-clinical-teal" />,
      content: "Bienvenue dans l'Académie NurseAcademy, une plateforme de simulation clinique ultra-réaliste propulsée par l'intelligence artificielle. Ici, chaque décision compte et chaque seconde influe sur le pronostic vital de votre patient virtuel.",
      cards: [
        { title: "IA Dynamique", desc: "Un moteur Gemini 1.5 Flash gère la physiologie et les réponses du patient.", icon: <Zap size={16} /> },
        { title: "Haute Fidélité", desc: "Des scénarios basés sur des protocoles hospitaliers réels.", icon: <Activity size={16} /> }
      ]
    },
    {
      title: "Interface de Contrôle",
      icon: <Monitor className="text-clinical-blue" />,
      content: "Votre poste de travail est divisé en zones stratégiques pour une gestion optimale de l'urgence.",
      cards: [
        { title: "Moniteur Multiparamétrique", desc: "Suivez l'ECG, la SpO2, la PA et la FR en temps réel.", icon: <Activity size={16} /> },
        { title: "Journal Infirmier", desc: "Historique complet de vos actions et des réponses du système.", icon: <FileText size={16} /> },
        { title: "Fiche de Traitement", desc: "Zone d'action pour administrer des soins et des médicaments.", icon: <Syringe size={16} /> }
      ]
    },
    {
      title: "Système de Communication",
      icon: <MessageSquare className="text-clinical-purple" />,
      content: "La communication est la clé. Utilisez la barre latérale pour choisir votre interlocuteur.",
      cards: [
        { title: "Le Patient", desc: "Interrogez-le sur ses symptômes et son ressenti.", icon: <Users size={16} /> },
        { title: "La Famille", desc: "Obtenez des antécédents précieux ou gérez leur anxiété.", icon: <Users size={16} /> },
        { title: "Le Médecin", desc: "Transmettez vos bilans via le protocole ISBAR.", icon: <Users size={16} /> }
      ]
    },
    {
      title: "Évaluation & Débriefing",
      icon: <ClipboardCheck className="text-clinical-amber" />,
      content: "Après chaque session, un rapport détaillé analyse vos performances selon la méthode PEARLS.",
      cards: [
        { title: "Score Global", desc: "Évaluation sur 100 basée sur l'ABCDE et la sécurité.", icon: <Zap size={16} /> },
        { title: "Points d'Apprentissage", desc: "Conseils personnalisés pour améliorer votre pratique.", icon: <BookOpen size={16} /> }
      ]
    }
  ];

  const nextTab = () => setActiveTab((prev) => (prev + 1) % sections.length);
  const prevTab = () => setActiveTab((prev) => (prev - 1 + sections.length) % sections.length);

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
        className="bg-clinical-bg border border-white/10 w-full max-w-4xl h-[85vh] flex flex-col relative shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden rounded-2xl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-clinical-teal via-clinical-blue to-clinical-purple"></div>
        
        {/* Header */}
        <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-4">
            <div className="bg-clinical-teal/10 p-3 border border-clinical-teal/20 rounded-lg">
                <BookOpen className="text-clinical-teal" size={24} />
            </div>
            <div>
                <h2 className="text-xl font-black font-display uppercase tracking-tight text-white">Guide de l'Académie</h2>
                <div className="text-[10px] text-clinical-teal/70 font-mono tracking-[0.3em] uppercase">Manuel Opérationnel v3.1</div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-500 hover:text-white hover:bg-white/5 rounded-full transition-all">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Sidebar Navigation */}
          <div className="w-full md:w-64 border-r border-white/5 bg-black/20 p-4 space-y-2 hidden md:block">
            {sections.map((section, idx) => (
              <button
                key={idx}
                onClick={() => setActiveTab(idx)}
                className={`w-full text-left p-4 rounded-xl transition-all flex items-center gap-3 group ${
                  activeTab === idx 
                    ? 'bg-clinical-teal/10 border border-clinical-teal/30 text-clinical-teal' 
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className={`${activeTab === idx ? 'text-clinical-teal' : 'text-slate-600 group-hover:text-slate-400'}`}>
                  {React.cloneElement(section.icon as React.ReactElement, { size: 18 })}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest">{section.title}</span>
              </button>
            ))}
          </div>

          {/* Main Display */}
          <div className="flex-1 p-8 overflow-y-auto custom-scrollbar relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {sections[activeTab].icon}
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{sections[activeTab].title}</h3>
                  </div>
                  <p className="text-slate-400 leading-relaxed text-sm font-light">
                    {sections[activeTab].content}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {sections[activeTab].cards.map((card, idx) => (
                    <div key={idx} className="p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-white/20 transition-all group">
                      <div className="w-8 h-8 bg-black/40 rounded-lg flex items-center justify-center mb-4 border border-white/5 text-clinical-teal group-hover:scale-110 transition-transform">
                        {card.icon}
                      </div>
                      <h4 className="text-xs font-black text-white uppercase tracking-widest mb-2">{card.title}</h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed uppercase tracking-wider">{card.desc}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Footer / Navigation */}
        <div className="p-6 border-t border-white/5 bg-black/40 flex justify-between items-center">
          <div className="flex gap-2">
            {sections.map((_, idx) => (
              <div 
                key={idx} 
                className={`h-1 rounded-full transition-all ${activeTab === idx ? 'w-8 bg-clinical-teal' : 'w-2 bg-white/10'}`}
              ></div>
            ))}
          </div>
          
          <div className="flex gap-4">
            <button 
              onClick={prevTab}
              className="p-3 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={activeTab === sections.length - 1 ? onClose : nextTab}
              className="px-8 py-3 bg-clinical-teal text-black font-black font-display uppercase tracking-widest text-[10px] rounded-xl hover:bg-white hover:scale-105 transition-all flex items-center gap-2"
            >
              {activeTab === sections.length - 1 ? "J'ai compris" : "Suivant"} <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CharterModal;
