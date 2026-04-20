
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FileText, X, ShieldCheck, TriangleAlert, Zap, Brain, Activity, User, HeartPulse, Check, XCircle, AlertTriangle, Clock, Pill, Stethoscope, Syringe, FlaskConical, Microscope, Home, Share2, Printer, Info, UserPlus, GraduationCap, ChevronRight } from 'lucide-react';
import { FinalReport, PatientState, AxisAnalysis, ChronologicalAction } from '../types';

interface ReportModalProps {
  onClose: () => void;
  onBack?: () => void;
  report: FinalReport | null;
  patientState: PatientState | null;
  labels: any;
  isRTL: boolean;
}

const ScoreCard: React.FC<{ 
  title: string; 
  icon: React.ReactNode; 
  data: AxisAnalysis | undefined; 
  color: 'blue' | 'emerald' | 'red';
}> = ({ title, icon, data, color }) => {
    if (!data) return null;

    const bgColors = {
        blue: 'bg-clinical-blue/5 border-clinical-blue/20',
        emerald: 'bg-clinical-teal/5 border-clinical-teal/20',
        red: 'bg-clinical-red/5 border-clinical-red/20'
    };

    const textColors = {
        blue: 'text-clinical-blue',
        emerald: 'text-clinical-teal',
        red: 'text-clinical-red'
    };

    const barColors = {
        blue: 'bg-clinical-blue',
        emerald: 'bg-clinical-teal',
        red: 'bg-clinical-red'
    };

    return (
        <div className={`p-6 border ${bgColors[color]} flex flex-col gap-4 bg-black/20 backdrop-blur-sm`}>
            {/* Header */}
            <div className="flex items-center gap-4 border-b border-white/5 pb-4">
                <div className={`p-3 bg-black/40 ${textColors[color]} border border-white/5`}>
                    {icon}
                </div>
                <div className="flex-1">
                    <h4 className={`font-bold uppercase text-[10px] font-mono tracking-[0.2em] ${textColors[color]}`}>{title}</h4>
                    <div className="text-[10px] text-slate-500 italic mt-1 font-light leading-relaxed">{data.comment}</div>
                </div>
                <div className="text-2xl font-black text-white font-mono tracking-tighter">{data.score}%</div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1 bg-black/60 overflow-hidden">
                <div className={`h-full ${barColors[color]} shadow-[0_0_10px_currentColor]`} style={{ width: `${data.score}%` }}></div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-1 gap-4 mt-2">
                {data.performed && data.performed.length > 0 ? (
                    <div className="text-[10px]">
                        <span className={`font-bold ${textColors[color]} flex items-center gap-2 mb-2 uppercase tracking-widest opacity-80`}><Check size={12}/> Actions Réalisées</span>
                        <ul className="pl-4 space-y-1.5 text-slate-400 font-mono">
                            {data.performed.map((s, i) => <li key={i} className="list-disc marker:text-slate-700">{s}</li>)}
                        </ul>
                    </div>
                ) : (
                     <div className="text-[10px] text-slate-700 italic flex items-center gap-2 font-mono">
                        <AlertTriangle size={12}/> Aucune action significative détectée.
                     </div>
                )}
                
                {data.missed && data.missed.length > 0 && (
                    <div className="text-[10px] mt-2 border-t border-white/5 pt-4">
                         <span className="font-bold text-clinical-red flex items-center gap-2 mb-2 uppercase tracking-widest opacity-80"><XCircle size={12}/> Actions Manquantes</span>
                        <ul className="pl-4 space-y-1.5 text-slate-400 font-mono">
                            {data.missed.map((s, i) => <li key={i} className="list-disc marker:text-clinical-red/30">{s}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}

const TimelineItem: React.FC<{ action: ChronologicalAction }> = ({ action }) => {
    const getIcon = (type: string) => {
        switch(type) {
            case 'MED': return <Pill size={14} className="text-clinical-blue"/>;
            case 'EXAM': return <Stethoscope size={14} className="text-clinical-teal"/>;
            case 'PROCEDURE': return <Syringe size={14} className="text-clinical-red"/>;
            case 'LAB': return <FlaskConical size={14} className="text-clinical-amber"/>;
            case 'CONSULT': return <UserPlus size={14} className="text-clinical-blue"/>;
            default: return <Activity size={14} className="text-slate-500"/>;
        }
    };

    const getStatusColor = (assessment: string) => {
        switch(assessment) {
            case 'OPTIMAL': return 'text-clinical-teal border-clinical-teal/20 bg-clinical-teal/5';
            case 'LATE': return 'text-clinical-amber border-clinical-amber/20 bg-clinical-amber/5';
            case 'EARLY': return 'text-clinical-blue border-clinical-blue/20 bg-clinical-blue/5';
            case 'WRONG_SEQUENCE': return 'text-clinical-red border-clinical-red/20 bg-clinical-red/5';
            case 'UNNECESSARY': return 'text-slate-500 border-white/5 bg-white/5';
            default: return 'text-slate-400 border-white/5 bg-white/5';
        }
    };

    return (
        <div className="relative pl-8 pb-8 last:pb-0 border-l border-white/5">
            <div className="absolute -left-[5px] top-0 w-[9px] h-[9px] bg-clinical-bg border border-white/20 rounded-full"></div>
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                    <span className="text-[9px] font-mono text-slate-600 bg-black/40 px-2 py-0.5 border border-white/5">{action.timestamp}</span>
                    <span className="text-[11px] font-bold font-mono text-slate-200 flex items-center gap-3 uppercase tracking-wider">
                        {getIcon(action.type)} {action.action}
                    </span>
                </div>
                
                <div className={`mt-1 p-3 border text-[10px] flex gap-3 items-start font-mono ${getStatusColor(action.timingAssessment)}`}>
                    <div className="font-black text-[9px] uppercase tracking-[0.2em] shrink-0 mt-0.5 opacity-60">{action.timingAssessment.replace('_', ' ')}</div>
                    <div className="leading-relaxed opacity-90">{action.comment}</div>
                </div>
            </div>
        </div>
    );
};

const ReportModal: React.FC<ReportModalProps> = ({ onClose, onBack, report, patientState, labels, isRTL }) => {
  const [showProfileHelp, setShowProfileHelp] = useState(false);
  
  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (!report) return;

    const shareText = `NURSESIM ACADEMY REPORT\n\nPatient: ${patientState?.name}\nDiagnosis: ${patientState?.diagnosis}\nScore: ${report.globalScore}/100\nProfile: ${report.playerProfile}\n\nJoin the simulation at nursesim.academy`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'NurseAcademy Report',
          text: shareText,
          url: window.location.href
        });
      } catch (err) {
        console.log('Share canceled');
      }
    } else {
      navigator.clipboard.writeText(shareText);
      alert('Report summary copied to clipboard!');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center md:p-8" 
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <motion.div 
        id="printable-report" 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-clinical-bg border border-white/10 w-full md:max-w-6xl h-full md:h-auto md:max-h-[90vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.5)] relative text-slate-200 overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-clinical-teal via-clinical-blue to-clinical-red z-10"></div>

        {/* Header - Fixed */}
        <div className="flex-none p-6 md:p-8 border-b border-white/5 relative bg-black/40">
          <div className={`no-print absolute top-6 ${isRTL ? 'left-6' : 'right-6'} flex gap-4`}>
            <button onClick={onClose} className="text-slate-600 hover:text-white transition-colors flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
              <Home size={20} /> <span className="hidden sm:inline">Menu</span>
            </button>
            <button onClick={onClose} className="text-slate-600 hover:text-white transition-colors">
              <X size={28} />
            </button>
          </div>
          <div className="flex items-center gap-6">
            <div className="p-4 bg-clinical-teal/10 border border-clinical-teal/20">
                <FileText className="text-clinical-teal" size={32} />
            </div>
            <div>
              <h2 className="text-3xl md:text-5xl font-black font-display tracking-tighter uppercase text-white drop-shadow-2xl">
                {labels.reportTitle}
              </h2>
              <div className="text-[10px] text-clinical-teal animate-pulse font-mono mt-2 tracking-[0.5em] font-black uppercase">
                Status: Finalized // System_Validated
              </div>
            </div>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 md:p-10 scroll-smooth custom-scrollbar min-h-0 bg-black/10">
          {report && (
            <div className="space-y-10">
              {/* TOP ROW: Global Score & Profile */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-black/40 p-8 border border-white/5 relative group md:col-span-1 flex flex-col justify-center items-center text-center">
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                      <div className="absolute -top-4 -right-4 p-2 opacity-5 group-hover:opacity-10 transition-opacity">
                        <ShieldCheck size={160} />
                      </div>
                  </div>
                  
                  <div className="relative z-10 flex flex-col items-center w-full">
                      <h3 className="text-clinical-teal text-[10px] font-bold uppercase mb-4 font-mono tracking-[0.4em]">{labels.globalScore}</h3>
                      <div className="text-8xl font-black text-white text-glow-teal tracking-tighter">{report.globalScore}</div>
                      <div className="mt-8 flex flex-col items-center gap-2 relative w-full">
                         <div className="flex items-center gap-2">
                            <span className="text-[9px] text-slate-600 font-mono uppercase tracking-[0.3em]">Operator Profile</span>
                            <button onClick={() => setShowProfileHelp(!showProfileHelp)} className="text-slate-700 hover:text-clinical-teal transition-colors">
                                <Info size={14} />
                            </button>
                         </div>
                         <span className={`px-4 py-2 text-[10px] font-black font-mono uppercase tracking-[0.2em] border 
                            ${report.playerProfile === 'EXPERT' || report.playerProfile === 'SÉCURITAIRE' ? 'text-clinical-teal border-clinical-teal/30 bg-clinical-teal/5' : 
                              report.playerProfile === 'À RISQUE' || report.playerProfile === 'DÉSORGANISÉ' ? 'text-clinical-red border-clinical-red/30 bg-clinical-red/5' :
                              'text-clinical-amber border-clinical-amber/30 bg-clinical-amber/5'}`}>
                            {report.playerProfile}
                         </span>
                         
                         {showProfileHelp && (
                             <div className="absolute top-full mt-4 w-72 bg-clinical-bg border border-white/10 p-5 z-50 text-left shadow-2xl animate-fade-in left-1/2 transform -translate-x-1/2 md:left-auto md:translate-x-0 backdrop-blur-xl">
                                 <h4 className="text-[10px] font-bold text-white mb-4 uppercase tracking-widest border-b border-white/5 pb-2">Profile Matrix</h4>
                                 <ul className="text-[10px] space-y-2 text-slate-400 font-mono">
                                     <li><strong className="text-clinical-teal">EXPERT:</strong> Precision & Efficiency.</li>
                                     <li><strong className="text-clinical-blue">SAFE:</strong> Protocol Adherence.</li>
                                     <li><strong className="text-clinical-amber">HESITANT:</strong> Decision Latency.</li>
                                     <li><strong className="text-clinical-amber">AGGRESSIVE:</strong> High Risk Interventions.</li>
                                     <li><strong className="text-purple-400">DISORGANIZED:</strong> Priority Failure.</li>
                                     <li><strong className="text-clinical-red">AT RISK:</strong> Critical Errors.</li>
                                 </ul>
                             </div>
                         )}
                      </div>
                  </div>
                </div>

                <div className="md:col-span-2 p-8 border border-white/5 bg-black/40 relative flex flex-col justify-center overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                        <Activity size={120} />
                    </div>
                    <h3 className="text-slate-600 text-[10px] font-bold mb-4 font-mono uppercase tracking-[0.4em]">{labels.finalDiag}</h3>
                    <p className="text-3xl md:text-5xl text-clinical-teal font-black text-glow-teal uppercase tracking-tight leading-none">{patientState?.diagnosis || report.pathologySummary?.diagnosis}</p>
                    <div className="mt-6 flex items-center gap-4 text-[10px] text-slate-500 font-mono uppercase tracking-widest">
                        <span>Initial: {report.initialState}</span>
                        <ChevronRight size={14} className="text-clinical-teal" />
                        <span>Final: {report.finalState}</span>
                    </div>
                </div>
              </div>

              {/* MONITORING ALERT */}
              {report.monitoringAlert && (
                  <div className="bg-clinical-red/10 border-2 border-clinical-red/30 p-6 flex items-center gap-6 animate-pulse">
                      <div className="p-4 bg-clinical-red/20 rounded-full text-clinical-red">
                          <AlertTriangle size={32} />
                      </div>
                      <div className="flex-1">
                          <h4 className="text-clinical-red font-black text-[12px] uppercase tracking-[0.2em] mb-1">Alerte Pédagogique : Monitorage</h4>
                          <p className="text-sm text-white font-mono leading-relaxed">{report.monitoringAlert}</p>
                      </div>
                  </div>
              )}

              {/* PEARLS DEBRIEF ANALYSIS */}
              {report.pearlsAnalysis && (
                  <div className="bg-clinical-teal/5 border border-clinical-teal/20 p-8 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-6 opacity-5">
                          <Brain size={160} />
                      </div>
                      <h3 className="text-clinical-teal font-black mb-8 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px] border-b border-clinical-teal/20 pb-4">
                        <GraduationCap size={18} /> AI GUIDED DEBRIEFING (PEARLS METHOD)
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 relative z-10">
                           <div className="space-y-8">
                                <div>
                                    <h4 className="text-[9px] font-black text-clinical-teal uppercase tracking-[0.4em] mb-3 opacity-60">{labels.pearls.description}</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed font-light">{report.pearlsAnalysis.description}</p>
                                </div>
                                <div>
                                    <h4 className="text-[9px] font-black text-clinical-teal uppercase tracking-[0.4em] mb-3 opacity-60">{labels.pearls.analysis}</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed font-light">{report.pearlsAnalysis.analysis}</p>
                                </div>
                                <div>
                                    <h4 className="text-[9px] font-black text-clinical-teal uppercase tracking-[0.4em] mb-3 opacity-60">{labels.pearls.strengths}</h4>
                                    <p className="text-sm text-clinical-teal leading-relaxed font-bold tracking-tight">{report.pearlsAnalysis.strengths}</p>
                                </div>
                           </div>
                           <div className="space-y-8 bg-black/40 p-8 border border-white/5">
                                <div>
                                    <h4 className="text-[9px] font-black text-clinical-blue uppercase tracking-[0.4em] mb-3 opacity-60">{labels.pearls.generalization}</h4>
                                    <p className="text-sm text-slate-400 leading-relaxed italic font-light">"{report.pearlsAnalysis.generalization}"</p>
                                </div>
                                <div className="pt-8 border-t border-white/5">
                                    <h4 className="text-[9px] font-black text-clinical-amber uppercase tracking-[0.4em] mb-3 opacity-60">{labels.pearls.application}</h4>
                                    <p className="text-sm text-white leading-relaxed font-black tracking-tight uppercase">{report.pearlsAnalysis.application}</p>
                                </div>
                           </div>
                      </div>
                  </div>
              )}

              {/* PATHOLOGY SUMMARY */}
              {report.pathologySummary && (
                  <div className="bg-black/40 border border-white/5 p-8">
                      <h3 className="text-clinical-blue font-black mb-6 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px] border-b border-clinical-blue/20 pb-4">
                        <Microscope size={18} /> PATHOLOGY INSIGHTS
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                           <div className="space-y-6">
                                <div>
                                    <h4 className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-2">Evolutionary Path</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed font-light">{report.pathologySummary.evolution}</p>
                                </div>
                                <div>
                                    <h4 className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] mb-2">Clinical Indicators</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed font-light">{report.pathologySummary.paraclinical}</p>
                                </div>
                           </div>
                           <div className="bg-clinical-blue/5 p-6 border-l-2 border-clinical-blue/30">
                                <h4 className="text-[9px] font-black text-clinical-blue uppercase tracking-[0.4em] mb-4">Management Protocol (Gold Standard)</h4>
                                <p className="text-sm text-clinical-blue/80 leading-relaxed whitespace-pre-line font-mono uppercase tracking-wider text-[11px]">{report.pathologySummary.management}</p>
                           </div>
                      </div>
                  </div>
              )}

              {/* CHRONOLOGICAL TIMELINE */}
              <div className="bg-black/40 border border-white/5 p-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-5">
                      <Clock size={160} />
                  </div>
                  <h3 className="text-clinical-teal font-black mb-10 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px] border-b border-clinical-teal/20 pb-4">
                      <Activity size={18} /> {labels.chronologyTitle}
                  </h3>
                  
                  {report.chronologicalReport && report.chronologicalReport.length > 0 ? (
                      <div className="mt-6">
                          {report.chronologicalReport.map((action, index) => (
                              <TimelineItem key={index} action={action} />
                          ))}
                      </div>
                  ) : (
                      <div className="text-center text-slate-700 italic text-[10px] py-12 font-mono tracking-widest uppercase">NO ACTION SEQUENCE RECORDED.</div>
                  )}
              </div>

              {/* DETAILED AXES ANALYSIS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <ScoreCard 
                    title="Technical Proficiency" 
                    icon={<Brain size={24}/>} 
                    data={report.detailedAnalysis?.technical} 
                    color="blue" 
                 />
                 <ScoreCard 
                    title="Communication & Ethics" 
                    icon={<User size={24}/>} 
                    data={report.detailedAnalysis?.nonTechnical} 
                    color="emerald" 
                 />
                 <ScoreCard 
                    title="Pathology Specifics" 
                    icon={<HeartPulse size={24}/>} 
                    data={report.detailedAnalysis?.pathologySpecific} 
                    color="red" 
                 />
              </div>

              {/* Action Plan & Errors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <h3 className="text-clinical-red font-black mb-6 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px] border-b border-clinical-red/20 pb-4">
                    <TriangleAlert size={18} /> {labels.keyErrors}
                  </h3>
                  <ul className="space-y-3 text-[11px] text-clinical-red font-mono uppercase tracking-wider">
                    {(report.keyErrors || []).map((e, i) => (
                      <li key={i} className="flex gap-4 bg-clinical-red/5 p-4 border-l-2 border-clinical-red/30">
                        <span className="text-clinical-red font-black">!</span> {e}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-clinical-teal font-black mb-6 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px] border-b border-clinical-teal/20 pb-4">
                    <ShieldCheck size={18} /> {labels.correctedPlan}
                  </h3>
                  <ul className="space-y-3 text-[11px] text-clinical-teal font-mono uppercase tracking-wider">
                    {(report.correctedPlan || []).map((p, i) => (
                      <li key={i} className="flex gap-4 bg-clinical-teal/5 p-4 border-l-2 border-clinical-teal/30">
                        <span className="opacity-40 font-black">{i + 1}.</span> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Learning Points */}
              <div className="bg-clinical-blue/5 border border-clinical-blue/20 p-8">
                <h3 className="text-clinical-blue font-black mb-6 font-mono flex items-center gap-3 uppercase tracking-[0.3em] text-[10px]">
                    <Zap size={18} /> LEARNING OBJECTIVES
                </h3>
                <div className="flex flex-wrap gap-3 mb-6">
                  {(report.alternatives || []).map((a, i) => (
                    <span key={i} className="bg-clinical-blue/10 text-clinical-blue px-3 py-1 text-[9px] border border-clinical-blue/20 font-mono uppercase tracking-widest">{a}</span>
                  ))}
                </div>
                <ul className="space-y-3">
                    {(report.learningPoints || []).map((point, i) => (
                        <li key={i} className="text-xs text-slate-400 flex gap-4 font-light leading-relaxed">
                            <span className="text-clinical-blue font-black">→</span> {point}
                        </li>
                    ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer - Fixed */}
        <div className="flex-none p-6 md:p-8 border-t border-white/5 bg-black/40">
          <div className="flex justify-between gap-6 flex-wrap">
            <div className="flex gap-3 no-print">
               {onBack && (
                 <button onClick={onBack} className="px-6 py-4 bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10 hover:border-white/50 transition-all text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3">
                    Retour
                 </button>
               )}
               <button onClick={handleShare} className="px-6 py-4 bg-white/5 hover:bg-clinical-teal/10 text-clinical-teal border border-white/10 hover:border-clinical-teal/50 transition-all text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3">
                  <Share2 size={18} /> <span className="hidden sm:inline">Export Data</span>
               </button>
               <button onClick={handlePrint} className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 hover:border-white/50 transition-all text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3">
                  <Printer size={18} /> <span className="hidden sm:inline">Print Report</span>
               </button>
            </div>

            <button onClick={onClose} className="no-print px-8 py-4 bg-clinical-teal text-black font-mono font-black uppercase tracking-[0.3em] transition-all text-[10px] flex items-center gap-3 ml-auto hover:bg-white">
              <Home size={16} /> Return to Base
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ReportModal;
