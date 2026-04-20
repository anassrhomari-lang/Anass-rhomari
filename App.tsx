
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PatientState, SimulationStatus, LogEntry, FinalReport, TestResult, Language, DiagnosisData, SavedGame, GameMode, CommunicationTarget } from './types';
import { PATHOLOGIES, INITIAL_VITALS_PLACEHOLDER, TRANSLATIONS } from './constants';
import { initializeSimulation, processAction, generateFinalReport, getPedagogicalHint } from './services/geminiService';
import Sidebar from './components/Sidebar';
import IsbarPanel from './components/IsbarPanel';
import { IsbarData } from './types';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { auth } from './services/firebase';
import { VoiceInteractionPanel } from './components/VoiceInteractionPanel';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { motion, AnimatePresence } from 'motion/react';

import Monitor from './components/Monitor';
import ActionPanel from './components/ActionPanel';
import PainScaleModal from './components/PainScaleModal';
import LogPanel from './components/LogPanel';
import PatientInfoPanel from './components/PatientInfoPanel';
import AuthModal from './components/AuthModal';
import DossierPanel from './components/DossierPanel';
import RightPanel from './components/RightPanel';

// Extracted Modals
import ReportModal from './components/ReportModal';
import ErrorModal from './components/ErrorModal';

import CharterModal from './components/CharterModal';
import BlocNotesModal from './components/BlocNotesModal';
import ProfileModal from './components/ProfileModal';
import SpecialistModal from './components/SpecialistModal';
import PrivacyModal from './components/PrivacyModal';
import TriageScreen from './components/TriageScreen';
import PreDebriefingScreen from './components/PreDebriefingScreen';
import ReflectionScreen from './components/ReflectionScreen';
import SplashScreen from './components/SplashScreen';
import { 
  Activity, 
  BrainCircuit, 
  Clock, 
  Cpu, 
  Dice5, 
  FileText, 
  LogOut, 
  Pause, 
  Play, 
  PlayCircle, 
  Scan, 
  School, 
  Settings, 
  Shield, 
  UserCircle, 
  BookOpen,
  Lock,
  LayoutList,
  User as UserIcon,
  TerminalSquare,
  UserPlus,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  Phone,
  Loader2,
  Send,
  Mic,
  MicOff,
  X
} from 'lucide-react';

export type SimulationPhase = 'IDLE' | 'BRIEFING' | 'ACTIVE' | 'TRIAGE' | 'PRE_DEBRIEFING' | 'REFLECTION' | 'REPORT';

const App: React.FC = () => {
  const [phase, setPhase] = useState<SimulationPhase>('IDLE');
  const [showSplash, setShowSplash] = useState(true);
  const [communicationTarget, setCommunicationTarget] = useState<CommunicationTarget>('NONE');
  const [scenarioStarted, setScenarioStarted] = useState(false);
  const [selectedPathology, setSelectedPathology] = useState<string>(PATHOLOGIES[0] || '');
  const [language, setLanguage] = useState<Language>('fr');
  
  // Game Mode State
  const [gameMode, setGameMode] = useState<GameMode>('EVALUATION');
  const [isPaused, setIsPaused] = useState(false);

  // Voice State
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'patient', text: string, timestamp: string}[]>([]);
  const recognitionRef = useRef<any>(null);

  const [isInitializing, setIsInitializing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiError, setApiError] = useState<{title: string, message: string, isQuota?: boolean} | null>(null);
  
  // Mobile Tabs State
  const [mobileTab, setMobileTab] = useState<'info' | 'logs' | 'actions'>('info');

  // Custom Hook for TTS
  const { speak, cancel: cancelSpeech, isSpeaking } = useTextToSpeech(language);

  // Auth & Profile State
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem('sov_guest_mode') === 'true');
  const [authInitialized, setAuthInitialized] = useState(false);
  
  // Modals
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCharterModal, setShowCharterModal] = useState(false);
  const [showBlocNotesModal, setShowBlocNotesModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSpecialistModal, setShowSpecialistModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showPainModal, setShowPainModal] = useState(false);
  
  // Game History
  const [gameHistory, setGameHistory] = useState<SavedGame[]>([]);
  
  const [pendingAction, setPendingAction] = useState<{ type: 'random' } | { type: 'specific', pathology: string } | null>(null);
  
  // Game State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [patientState, setPatientState] = useState<PatientState | null>(null);
  const [monitorConnected, setMonitorConnected] = useState(false);
  const [monitoringActivationTime, setMonitoringActivationTime] = useState<number | null>(null);
  const [criticalEvents, setCriticalEvents] = useState<{time: number, message: string}[]>([]);
  const [painEvaluations, setPainEvaluations] = useState<{time: number, score: number}[]>([]);
  const [analgesiaTime, setAnalgesiaTime] = useState<number | null>(null);
  const [painAlerts, setPainAlerts] = useState<string[]>([]);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [report, setReport] = useState<FinalReport | null>(null);
  const [showReport, setShowReport] = useState(false);
  
  const [patientDialogues, setPatientDialogues] = useState<{timestamp: string, text: string}[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  
  // ISBAR tracking
  const [isbarData, setIsbarData] = useState<IsbarData>({
    identity: '',
    situation: '',
    background: '',
    assessment: '',
    recommendation: ''
  });

  const handleIsbarChange = (field: keyof IsbarData, value: string) => {
    setIsbarData(prev => ({ ...prev, [field]: value }));
  };

  const handleSendTransmission = () => {
    addLog({ source: 'PLAYER', message: "Transmission ISBAR envoyée au médecin.", type: 'success' });
    handleAction('CONSULT', "Transmission ISBAR structurée envoyée.");
  };

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      
      const langMap: Record<Language, string> = {
        'fr': 'fr-FR',
        'en': 'en-US',
        'es': 'es-ES',
        'ar': 'ar-SA'
      };
      recognition.lang = langMap[language];

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      
      recognition.onresult = (event: any) => {
        const current = event.results[event.results.length - 1];
        const text = current[0].transcript;
        setTranscript(text);
        
        if (current.isFinal) {
          handleFinalTranscript(text);
        }
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  const handleFinalTranscript = (text: string) => {
    if (!text.trim()) return;
    
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setChatMessages(prev => [...prev, { role: 'user', text, timestamp }]);
    handleAction('PATIENT', text);
    setTranscript('');
  };

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  }, [isListening]);

  // Sync initial patient complaints to chat
  useEffect(() => {
    if (patientState?.complaints && chatMessages.length === 0) {
        setChatMessages([{
            role: 'patient',
            text: patientState.complaints,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        }]);
    }
  }, [patientState?.complaints]);
  const patientStateRef = useRef(patientState);
  const logsRef = useRef(logs);
  const timeElapsedRef = useRef(timeElapsed);
  const monitorConnectedRef = useRef(monitorConnected);

  // Keep refs in sync
  useEffect(() => { patientStateRef.current = patientState; }, [patientState]);
  useEffect(() => { logsRef.current = logs; }, [logs]);
  useEffect(() => { timeElapsedRef.current = timeElapsed; }, [timeElapsed]);
  useEffect(() => { monitorConnectedRef.current = monitorConnected; }, [monitorConnected]);

  // --- HISTORY MANAGEMENT ---
  const getHistoryStorageKey = useCallback(() => {
    if (user) return `nurseacademy_history_${user.uid}`;
    if (isGuest) return `nurseacademy_history_guest`;
    return null;
  }, [user, isGuest]);

  useEffect(() => {
    const key = getHistoryStorageKey();
    if (key) {
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          setGameHistory(JSON.parse(saved));
        } catch (e) {
          console.error("Failed to load history", e);
          setGameHistory([]);
        }
      } else {
        setGameHistory([]); 
      }
    } else {
        setGameHistory([]); 
    }
  }, [getHistoryStorageKey]);

  const saveToHistory = (newReport: FinalReport, state: PatientState) => {
    const key = getHistoryStorageKey();
    if (!key) return; 

    const newGame: SavedGame = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      pathology: state.diagnosis, 
      score: newReport.globalScore,
      report: newReport,
      patientName: state.name
    };
    
    setGameHistory(prevHistory => {
        const updatedHistory = [...prevHistory, newGame];
        localStorage.setItem(key, JSON.stringify(updatedHistory));
        return updatedHistory;
    });
  };

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthInitialized(true);
      
      if (currentUser) {
          setIsGuest(false);
          localStorage.removeItem('sov_guest_mode');
      }
    });
    return () => unsubscribe();
  }, []);

  // Handle Pending Actions after Auth
  useEffect(() => {
    if ((user || isGuest) && pendingAction) {
        if (pendingAction.type === 'random') {
            const randomPathology = PATHOLOGIES[Math.floor(Math.random() * PATHOLOGIES.length)];
            startSimulation(randomPathology); 
        } else if (pendingAction.type === 'specific') {
            startSimulation(pendingAction.pathology);
        }
        setPendingAction(null);
        setShowAuthModal(false);
    }
  }, [user, isGuest, pendingAction]);

  // Timer - Respects Paused State
  useEffect(() => {
    if (scenarioStarted && patientState?.status === SimulationStatus.RUNNING && !isPaused) {
      const interval = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [scenarioStarted, patientState?.status, isPaused]);

  // Pain Simulation Logic
  useEffect(() => {
    if (!scenarioStarted || !patientState || isPaused) return;

    const currentTime = timeElapsed;
    const lastEval = painEvaluations[painEvaluations.length - 1];
    
    // 1. Agitation if high pain and not evaluated after 10 min
    if (patientState.painScore >= 7 && !lastEval && currentTime === 600) {
        setPatientState(prev => prev ? {
            ...prev,
            emotionalState: "Agité, souffrant visiblement",
            vitals: { ...prev.vitals, hr: prev.vitals.hr + 10 }
        } : null);
        addLog({ source: 'PATIENT', message: "Le patient semble de plus en plus agité et gémit de douleur.", type: 'warning' });
    }

    // 2. Improvement after analgesia
    if (analgesiaTime && currentTime === analgesiaTime + 1800) {
        setPatientState(prev => prev ? {
            ...prev,
            emotionalState: "Calme, soulagé",
            painScore: Math.max(0, prev.painScore - 3)
        } : null);
        addLog({ source: 'SYSTEM', message: "L'antalgique semble faire effet. Le patient se détend.", type: 'success' });
        
        // Check for re-evaluation
        const reEval = painEvaluations.find(e => e.time >= analgesiaTime && e.time <= analgesiaTime + 1800);
        if (!reEval) {
            setPainAlerts(prev => [...prev, "Vous n'avez pas vérifié l'efficacité du traitement"]);
        }
    }
  }, [timeElapsed, scenarioStarted, isPaused]);

  // Refined Complexity Logic for Smart Simulation Timing
  const getActionComplexity = (details: string): { duration: number } => {
    const d = details.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    // 1. HEAVY IMAGING (SCAN / MRI)
    if (d.includes('scanner') || d.includes('tdm') || d.includes('ct ') || d.includes('irm') || d.includes('mri') || d.includes('angio')) {
      return { duration: 4000 };
    }
    // 2. LIGHT IMAGING (X-RAY / ECHO)
    if (d.includes('radio') || d.includes('x-ray') || d.includes('echo') || d.includes('fast') || d.includes('ultrasound') || d.includes('cliche')) {
      return { duration: 2500 };
    }

    // 3. MONITORING & ECG
    if ((d.includes('scope') || d.includes('monitor') || d.includes('cardio') || d.includes('tension')) && !d.includes('12')) {
      return { duration: 1500 };
    }
    if (d.includes('ecg') || d.includes('12') || d.includes('deriv')) {
      return { duration: 2500 };
    }

    // 4. BIOLOGY / LABS
    if (d.includes('gaz') || d.includes('sang') || d.includes('blood') || d.includes('nfs') || d.includes('iono') || d.includes('tropo') || d.includes('abg') || d.includes('bilan') || d.includes('bio') || d.includes('lactate')) {
      return { duration: 3000 };
    }

    // 5. PROCEDURES (INTERVENTIONS)
    const procKeywords = [
        'intubat', 'lame', 'mandrin', 'iot',
        'massag', 'cpr', 'choc', 'defib', 'cee',
        'sonde', 'sondage', 'urinaire', 'naso', 'ng',
        'cath', 'kt', 'vvp', 'voie', 'line', 'central', 'picc',
        'drain', 'ponction', 'thoraco', 'exsuffl',
        'pose', 'mise en place', 'injection', 'pansement', 'compress'
    ];
    
    if (procKeywords.some(k => d.includes(k))) {
       return { duration: 2500 };
    }

    // Default for Drugs (Pills) or simple interactions
    return { duration: 1000 };
  };

  // Helper to mask patient identity until checked
  const formatPatientName = (name: string, checked: boolean) => {
    if (!name) return "";
    if (checked) return name;
    
    return name.split(' ').map(part => {
      if (part.length <= 1) return part;
      if (part.includes('.') || part.includes(',')) return part;
      return part[0] + '.'.repeat(part.length - 1);
    }).join(' ');
  };

  const formatPatientAge = (age: number, checked: boolean) => {
    return checked ? `${age}` : "X";
  };

  // STABILIZED HANDLE ACTION USING REFS (Needs to be defined BEFORE it is used in useEffect)
  const handleAction = useCallback(async (type: string, details: string) => {
    const currentState = patientStateRef.current;
    if (!currentState) return;

    // Prevent action if paused
    if (isPaused) return;
    setIsProcessing(true);

    const timestamp = new Date().toLocaleTimeString(language === 'fr' ? 'fr-FR' : 'en-US');
    setApiError(null);

    const complexity = getActionComplexity(details);
    
    // Determine target for this specific action
    const currentTarget = ['PATIENT', 'FAMILY', 'DOCTOR', 'AS', 'NONE'].includes(type) 
        ? (type as CommunicationTarget) 
        : communicationTarget;

    const lowerDetail = details.toLowerCase();
    const isMonitorAction = type === 'monitor' || lowerDetail.includes('scope') || lowerDetail.includes('monitor') || lowerDetail.includes('ecg') || lowerDetail.includes('activer le monitoring');
    
    if (isMonitorAction && !monitorConnectedRef.current) {
      setMonitorConnected(true);
      setMonitoringActivationTime(timeElapsedRef.current);
      addLog({ source: 'PLAYER', message: "//SYSTEM - Monitoring activé", type: 'success' });
    }

    if (details === 'ÉVALUATION DOULEUR') {
      setShowPainModal(true);
      return; // Handled by modal
    }

    // Detect analgesia
    const analgesics = ['morphine', 'paracetamol', 'paracétamol', 'perfalgan', 'tramadol', 'fentanyl', 'antalgique', 'antalgie'];
    const isAnalgesia = analgesics.some(a => lowerDetail.includes(a));
    
    if (isAnalgesia) {
        const currentTime = timeElapsedRef.current;
        setAnalgesiaTime(currentTime);
        
        // Pedagogical check: Analgesia without evaluation
        if (painEvaluations.length === 0) {
            setPainAlerts(prev => [...prev, "Vous avez traité une douleur sans l'avoir quantifiée"]);
        }
    }

    // Identity check detection
    const isIdentityCheck = lowerDetail.includes('identité') || 
                            lowerDetail.includes('nom') || 
                            lowerDetail.includes('prénom') || 
                            lowerDetail.includes('comment vous appelez') ||
                            lowerDetail.includes('appelé') ||
                            (lowerDetail.includes('bracelet') && (lowerDetail.includes('vérifier') || lowerDetail.includes('regarder')));
    
    try {
      const history = logsRef.current.filter(l => l.source === 'PLAYER').map(l => l.message);
      const currentTime = timeElapsedRef.current; 

      const [response] = await Promise.all([
         processAction(currentState, details, currentTime, history, language, currentTarget),
         new Promise(resolve => setTimeout(resolve, complexity.duration))
      ]);
      
      let newHistory = currentState.history;
      if (response.updatedHistory) {
         if (!newHistory.includes(response.updatedHistory)) {
             newHistory = newHistory === "Unknown / Not asked yet" || newHistory.includes("Inconnu") || newHistory.includes("No information") 
               ? response.updatedHistory 
               : newHistory + "\n\n" + response.updatedHistory;
         }
      }

      const updatedState: PatientState = {
        ...currentState,
        vitals: response.vitals,
        visualCondition: response.visualUpdate,
        emotionalState: response.emotionalUpdate || currentState.emotionalState,
        status: response.newStatus as SimulationStatus,
        history: newHistory,
        scenarioTime: currentTime,
        identitovigilanceChecked: currentState.identitovigilanceChecked || isIdentityCheck
      };
      setPatientState(updatedState);

      // Check for critical events for pedagogical feedback
      const isCritical = response.vitals.hr === 0 || response.vitals.spo2 < 85 || response.vitals.sbp < 80;
      if (isCritical) {
          setCriticalEvents(prev => {
              // Only add if not already in a critical window or different type
              const lastEvent = prev[prev.length - 1];
              if (!lastEvent || (currentTime - lastEvent.time > 60)) {
                  let msg = "Détérioration critique";
                  if (response.vitals.hr === 0) msg = "Arrêt cardiaque";
                  else if (response.vitals.spo2 < 85) msg = "Désaturation sévère";
                  else if (response.vitals.sbp < 80) msg = "Choc profond";
                  
                  return [...prev, { time: currentTime, message: msg }];
              }
              return prev;
          });
      }

      // --- LOG ACTION SUCCESS (Strict Filtering) ---
      // Prefer AI specific feedback for the journal if available, otherwise use generic.
      const isSystem = type === 'SYSTEM';
      const actionDoneMessage = isSystem ? details : (response.feedback || `L'action "${details}" est effectuée.`);
      addLog({ 
        source: isSystem ? 'SYSTEM' : (details.startsWith('CONSULT:') ? 'SPECIALIST' : 'PLAYER'), 
        message: actionDoneMessage, 
        type: isSystem ? 'warning' : 'info', 
        analysis: response.analysis 
      });

      // --- HANDLE REVEALED DATA (CLINIQUE TAB) ---
      if (response.revealed_clinical_data && response.revealed_clinical_data.length > 0) {
          const newInfo = response.revealed_clinical_data.join('\n- ');
          setPatientState(prev => prev ? ({
              ...prev,
              history: prev.history === "Unknown / Not asked yet" || prev.history.includes("Aucune donnée") 
                ? `- ${newInfo}` 
                : `${prev.history}\n- ${newInfo}`
          }) : null);
          
          // Log findings to journal for clarity
          addLog({
              source: 'SYSTEM',
              message: `Données cliniques révélées :\n- ${newInfo}`,
              type: 'success'
          });
      }

      // --- HANDLE MULTIPLE TEST RESULTS (PARACLINIQUE TAB) ---
      if (response.testResults && response.testResults.length > 0) {
          const newResults = response.testResults.map(tr => ({
               id: Math.random().toString(36).substr(2, 9),
               timestamp,
               ...tr
          }));
          
          setTestResults(prev => [...prev, ...newResults]);
          // No more "Result received" logs in the journal, they appear in the tab.
      }

      // --- HANDLE PHYSIOLOGICAL CHANGES (DELTAS) ---
      if (response.physiological_change) {
          const { heart_rate_delta, pain_level_delta, respiratory_rate_delta, spo2_delta } = response.physiological_change;
          setPatientState(prev => prev ? ({
              ...prev,
              vitals: {
                  ...prev.vitals,
                  hr: prev.vitals.hr + (heart_rate_delta || 0),
                  rr: prev.vitals.rr + (respiratory_rate_delta || 0),
                  spo2: Math.min(100, prev.vitals.spo2 + (spo2_delta || 0))
              },
              painScore: Math.max(0, Math.min(10, (prev.painScore || 0) + (pain_level_delta || 0)))
          }) : null);
      }

      if (response.patientSpeech) {
        setChatMessages(prev => [...prev, { role: 'patient', text: response.patientSpeech!, timestamp }]);
        speak(
            response.patientSpeech, 
            currentState.gender, 
            currentState.vitals, 
            response.emotionalUpdate || currentState.emotionalState, 
            currentState.painScore, 
            response.voiceParams,
            currentState.diagnosis,
            currentState.visualCondition
        );
      }

      if (response.interlocutorSpeech) {
        const interlocutorSource = (currentTarget === 'FAMILY' || currentTarget === 'AS') ? 'SYSTEM' : 'SPECIALIST';
        addLog({ source: interlocutorSource, message: `[${currentTarget}] ${response.interlocutorSpeech}`, type: 'info' });
        speak(
            response.interlocutorSpeech, 
            'Male', 
            undefined, 
            "Calm and professional", 
            0, 
            undefined,
            undefined,
            undefined
        );
      }

      if (response.newStatus === SimulationStatus.DECEASED) {
        addLog({ source: 'SYSTEM', message: TRANSLATIONS[language].deceased, type: 'critical' });
      } else if (response.newStatus === SimulationStatus.STABILIZED || response.newStatus === SimulationStatus.TRANSFERRED) {
        addLog({ source: 'SYSTEM', message: TRANSLATIONS[language].stabilized, type: 'success' });
      }
    } catch (error: any) {
      console.error(error);
      const isQuota = error.message?.includes('429') || error.message?.includes('quota');
      if (isQuota) {
         setApiError({
             title: "System Overload (429)",
             message: "Simulated Hospital System is busy. Please wait 30s before retry.",
             isQuota: true
         });
      } else {
         addLog({ source: 'SYSTEM', message: "Error processing action.", type: 'critical' });
      }
    } finally {
      setIsProcessing(false);
    }
  }, [language, speak, isPaused, gameMode]); 

  // Check for 10-minute complication trigger
  useEffect(() => {
      if (scenarioStarted && timeElapsed === 600) { // 600 seconds = 10 minutes
          addLog({ source: 'SYSTEM', message: '10 MINUTES ÉCOULÉES. ÉVALUATION DE LA STABILITÉ...', type: 'warning' });
          handleAction('SYSTEM', 'TIME_TRIGGER_10MIN');
      }
  }, [timeElapsed, scenarioStarted, handleAction]);

  useEffect(() => {
    (window as any).handleAppAction = handleAction;
    return () => {
      delete (window as any).handleAppAction;
    };
  }, [handleAction]);

  const addLog = (entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const timestamp = new Date().toLocaleTimeString(language === 'fr' ? 'fr-FR' : 'en-US');
    setLogs(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      timestamp,
      ...entry
    }]);
  };

  const t = TRANSLATIONS[language];

  const startSimulation = async (pathology: string) => {
    if (!user && !isGuest) {
      setPendingAction({ type: 'specific', pathology });
      setShowAuthModal(true);
      return;
    }

    setIsInitializing(true);
    setScenarioStarted(false);
    setMonitorConnected(false);
    setMonitoringActivationTime(null);
    setCriticalEvents([]);
    setPainEvaluations([]);
    setAnalgesiaTime(null);
    setPainAlerts([]);
    setLogs([]);
    setPatientDialogues([]);
    setTestResults([]);
    setReport(null);
    setShowReport(false);
    setApiError(null);
    setIsbarData({
      identity: '',
      situation: '',
      background: '',
      assessment: '',
      recommendation: ''
    });
    cancelSpeech();
    setIsPaused(false);
    
    try {
      // Start both the simulation initialization and a minimum delay timer
      const [initialState] = await Promise.all([
        initializeSimulation(pathology, language),
        new Promise(resolve => setTimeout(resolve, 2500)) // 2.5s minimum loading time
      ]);
      
      setPatientState(initialState);
      setScenarioStarted(true);
      setPhase('BRIEFING');
      setTimeElapsed(0);
      setMonitorConnected(false);
      setMobileTab('info');
      
      addLog({ source: 'SYSTEM', message: `SIMULATION START [MODE: ${gameMode}]`, type: 'info' });
      addLog({ source: 'SYSTEM', message: "Patient admitted. Diagnosis hidden.", type: 'warning' });
      
      if (initialState.complaints) {
          // Patient speech moved to ACTIVE phase start
      }
    } catch (error: any) {
      console.error(error);
      const isQuota = error.message?.includes('429') || error.message?.includes('quota');
      setApiError({
         title: isQuota ? "API Quota Exceeded / Limite Atteinte" : "Simulation Error",
         message: isQuota ? "Google API rate limit or daily quota reached." : "Failed to initialize the simulation.",
         isQuota
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const startVoiceRecognition = (specificTarget: string | null = null) => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      addLog({ source: 'SYSTEM', message: "Voice recognition not supported in this browser.", type: 'warning' });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'fr' ? 'fr-FR' : language === 'es' ? 'es-ES' : language === 'ar' ? 'ar-SA' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      const target = specificTarget || communicationTarget || 'PLAYER';
      handleAction(target, transcript);
      if (communicationTarget !== 'NONE') setCommunicationTarget('NONE');
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  const handleStartRandom = () => {
    if (PATHOLOGIES.length === 0) return;
    const randomPathology = PATHOLOGIES[Math.floor(Math.random() * PATHOLOGIES.length)];
    startSimulation(randomPathology);
  };

  const handleIsbarSave = useCallback((data: IsbarData) => {
      setIsbarData(data);
      addLog({ 
          source: 'PLAYER', 
          message: `Dossier de Soins (ISBAR) mis à jour.`, 
          type: 'info' 
      });
  }, [language]);

  // New Hint Handler for Training Mode
  const handleHint = useCallback(async () => {
      const currentState = patientStateRef.current;
      if (!currentState || gameMode !== 'TRAINING') return;

      try {
          const hint = await getPedagogicalHint(currentState, logsRef.current, language);
          addLog({ source: 'MENTOR', message: `Suggestion: ${hint}`, type: 'hint' });
      } catch (e) {
          console.error("Hint failed", e);
      }
  }, [language, gameMode]);

  const handleEndSimulation = useCallback(async () => {
    if (!patientStateRef.current) return;
    setPhase('TRIAGE');
  }, []);

  const handleTriageComplete = (triageLevel: string) => {
    addLog({ source: 'SYSTEM', message: `Triage effectué: Niveau ${triageLevel}`, type: 'info' });
    setPhase('PRE_DEBRIEFING');
  };

  const handlePreDebriefingComplete = () => {
    setPhase('REFLECTION');
  };

  const handleReflectionComplete = async () => {
    const currentState = patientStateRef.current;
    if (!currentState) return;
    
    try {
      const monitoringData = {
          activationTime: monitoringActivationTime,
          criticalEvents: criticalEvents
      };
      const painData = {
          evaluations: painEvaluations,
          analgesiaTime: analgesiaTime,
          alerts: painAlerts
      };
      const finalReport = await generateFinalReport(currentState, logsRef.current, language, isbarData, monitoringData, painData);
      setReport(finalReport);
      saveToHistory(finalReport, currentState);
      setShowReport(true);
      setPhase('REPORT');
    } catch (error) {
      setApiError({ title: "Erreur Rapport", message: "Impossible de générer le rapport final." });
    }
  };

  const handleReturnToMenu = useCallback(() => {
      setScenarioStarted(false);
      setPatientState(null);
      setLogs([]);
      setReport(null);
      setShowReport(false);
      setTestResults([]);
      setPatientDialogues([]);
      cancelSpeech();
      setIsPaused(false);
  }, [cancelSpeech]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleLogout = async () => {
    if (user) await signOut(auth);
    setIsGuest(false);
    localStorage.removeItem('sov_guest_mode');
    setGameHistory([]); 
    setPendingAction(null);
    setScenarioStarted(false);
    cancelSpeech();
  };

  const handleSidebarAction = (id: string) => {
    if (['PATIENT', 'FAMILY', 'DOCTOR', 'AS', 'KEYBOARD'].includes(id)) {
      if (communicationTarget === id) {
        // If already selected, deactivate everything
        setCommunicationTarget('NONE');
        if (id === 'PATIENT' && isListening) {
          toggleListening();
        }
        cancelSpeech();
      } else {
        setCommunicationTarget(id as CommunicationTarget);
        // Auto-start listening if switching to PATIENT
        if (id === 'PATIENT' && !isListening) {
          toggleListening();
        }
      }
    } else {
      switch (id) {
        case 'CALL':
          setShowSpecialistModal(true);
          break;
        case 'TRANSM':
          setShowBlocNotesModal(true);
          break;
      }
    }
  };

  const isRTL = language === 'ar';

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (!authInitialized || isInitializing) {
      return (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-screen w-full flex items-center justify-center bg-clinical-bg"
          >
              <div className="flex flex-col items-center gap-8">
                  <div className="relative">
                    <div className="w-24 h-24 border-2 border-clinical-teal/20 rounded-full"></div>
                    <div className="absolute inset-0 w-24 h-24 border-t-2 border-clinical-teal rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Activity className="text-clinical-teal animate-pulse" size={32} />
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-3">
                      <div className="text-3xl font-black tracking-tighter uppercase text-white">NURSE<span className="text-clinical-teal">ACADEMY</span></div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="text-clinical-teal font-mono animate-pulse tracking-[0.5em] uppercase text-[10px] opacity-70">
                          {isInitializing ? "Génération du Scénario Clinique..." : "Initialisation du Système..."}
                        </div>
                        {isInitializing && (
                          <div className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">
                            Synchronisation des paramètres physiologiques...
                          </div>
                        )}
                      </div>
                  </div>
              </div>
          </motion.div>
      );
  }

  // --- START SCREEN ---
  if (!scenarioStarted) {
    const shouldLockScroll = showAuthModal || showCharterModal || showBlocNotesModal || showProfileModal || showReport || !!apiError || showPrivacyModal;

    return (
      <div 
        className={`h-full w-full relative bg-clinical-bg font-sans text-slate-300 overscroll-none ${shouldLockScroll ? 'overflow-hidden' : 'overflow-y-auto'}`}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <div className="scanline-overlay"></div>
        <div className="crt-vignette"></div>
        
        <div className="fixed inset-0 z-0 opacity-40">
            <img 
                src="https://images.unsplash.com/photo-1516549655169-df83a0774514?q=80&w=2070&auto=format&fit=crop" 
                alt="Nursing Simulation Background" 
                className="w-full h-full object-cover"
                style={{ filter: 'grayscale(1) contrast(1.2) brightness(0.4)' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-clinical-bg via-transparent to-clinical-bg"></div>
        </div>

        {/* MODALS */}
        <AnimatePresence>
            {showPainModal && (
              <PainScaleModal 
                isOpen={showPainModal}
                onClose={() => setShowPainModal(false)}
                onConfirm={(score) => {
                  const currentTime = timeElapsedRef.current;
                  setPainEvaluations(prev => [...prev, { time: currentTime, score }]);
                  addLog({ 
                    source: 'PLAYER', 
                    message: `//USER - Évaluation douleur: ${score}/10`, 
                    type: 'success' 
                  });
                  setShowPainModal(false);
                }}
                currentPainScore={patientState?.painScore || 0}
              />
            )}
            {apiError && <ErrorModal apiError={apiError} onDismiss={() => setApiError(null)} />}
            {showCharterModal && <CharterModal onClose={() => setShowCharterModal(false)} />}
            {showPrivacyModal && <PrivacyModal onClose={() => setShowPrivacyModal(false)} />}
            {showProfileModal && <ProfileModal onClose={() => setShowProfileModal(false)} history={gameHistory} userEmail={user?.email || (isGuest ? 'Guest' : null)} onOpenReport={(r) => { setReport(r); setShowReport(true); }} />}
            {showReport && <ReportModal onClose={() => setShowReport(false)} report={report} patientState={patientState} labels={t} isRTL={isRTL} />}
            {showAuthModal && (
              <AuthModal 
                onClose={() => { setShowAuthModal(false); setPendingAction(null); }} 
                onGuest={() => { setIsGuest(true); localStorage.setItem('sov_guest_mode', 'true'); setShowAuthModal(false); }}
                labels={t.auth} 
                language={language}
              />
            )}
        </AnimatePresence>

        <div className="relative z-10 w-full max-w-7xl mx-auto p-6 lg:p-12 min-h-screen flex flex-col justify-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <motion.div 
                    initial={{ opacity: 0, x: -40 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="lg:col-span-7 space-y-8"
                >
                    <div className="space-y-4">
                         <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-clinical-teal/30 bg-clinical-teal/5 text-clinical-teal text-[10px] font-display font-bold uppercase tracking-[0.2em]">
                            <Scan size={12} className="animate-pulse" />
                            Système Prêt
                         </div>
                         
                         <h1 className="text-7xl md:text-9xl font-black tracking-tight leading-[0.85] font-display">
                            NURSESIM<br/>
                            <span className="text-clinical-teal text-glow-teal">ACADEMY</span>
                         </h1>
                         
                         <p className="text-xl text-slate-400 max-w-xl leading-relaxed font-light border-l-2 border-clinical-teal/30 pl-8 py-2">
                            {t.subtitle}
                         </p>
                    </div>

                    <div className="flex gap-4 flex-wrap">
                         <button onClick={() => setShowCharterModal(true)} className="tech-button flex items-center gap-2">
                            <BookOpen size={14} /> Charter
                        </button>
                        <button onClick={() => setShowPrivacyModal(true)} className="tech-button flex items-center gap-2">
                            <Lock size={14} /> Privacy
                        </button>
                        {(user || isGuest) && (
                             <button onClick={() => setShowProfileModal(true)} className="tech-button flex items-center gap-2">
                                <UserCircle size={14} /> Profile
                            </button>
                        )}
                    </div>
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="lg:col-span-5"
                >
                    <div className="command-panel p-8 space-y-8">
                        <div className="flex justify-between items-center border-b border-white/5 pb-6">
                             <div className="flex items-center gap-3 text-[10px] font-display font-bold">
                                 <div className={`w-2.5 h-2.5 rounded-full ${user ? 'bg-clinical-teal shadow-[0_0_15px_#00f5d4]' : 'bg-slate-700'}`}></div>
                                 {user ? (
                                   <div className="flex items-center gap-4">
                                     <span className="text-clinical-teal truncate max-w-[150px] tracking-wider">{user.email}</span>
                                     <button onClick={handleLogout} className="text-slate-500 hover:text-clinical-red transition-colors">
                                       <LogOut size={14} />
                                     </button>
                                   </div>
                                 ) : (
                                   <span className="text-slate-500 tracking-widest uppercase">{isGuest ? "Mode Invité" : "Non Autorisé"}</span>
                                 )}
                             </div>

                             <div className="flex gap-4 items-center">
                               <div className="flex gap-1.5 p-1 bg-white/5 rounded-lg border border-white/5">
                                 {(['fr', 'en', 'es', 'ar'] as Language[]).map(lang => (
                                     <button key={lang} onClick={() => setLanguage(lang)} className={`w-9 h-7 text-[10px] font-display font-black uppercase transition-all rounded-md ${language === lang ? 'bg-clinical-teal text-black shadow-lg shadow-clinical-teal/20' : 'text-slate-500 hover:text-slate-300'}`}>
                                        {lang}
                                     </button>
                                 ))}
                               </div>

                             </div>
                        </div>

                        <div className="space-y-6">
                            <div className="flex p-1.5 bg-black/40 rounded-xl border border-white/10">
                               <button 
                                  onClick={() => setGameMode('TRAINING')}
                                  className={`flex-1 py-3.5 text-[11px] font-bold font-display uppercase tracking-widest transition-all rounded-lg ${gameMode === 'TRAINING' ? 'bg-clinical-teal text-black shadow-lg shadow-clinical-teal/20' : 'text-slate-500 hover:text-clinical-teal'}`}
                               >
                                  {t.modes.training}
                               </button>
                               <button 
                                  onClick={() => setGameMode('EVALUATION')}
                                  className={`flex-1 py-3.5 text-[11px] font-bold font-display uppercase tracking-widest transition-all rounded-lg ${gameMode === 'EVALUATION' ? 'bg-clinical-red text-white shadow-lg shadow-clinical-red/20' : 'text-slate-500 hover:text-clinical-red'}`}
                               >
                                  {t.modes.evaluation}
                               </button>
                            </div>

                            <button onClick={handleStartRandom} className="w-full group p-6 flex items-center gap-6 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 hover:border-clinical-teal/30 transition-all">
                              <div className="p-4 rounded-xl bg-clinical-teal/10 border border-clinical-teal/20 group-hover:border-clinical-teal transition-colors">
                                  <Dice5 className="text-clinical-teal w-8 h-8" />
                              </div>
                              <div className="text-left">
                                  <div className="text-xl font-bold font-display tracking-tight text-white">{t.randomScenario}</div>
                                  <div className="text-[10px] text-slate-500 font-display font-bold uppercase tracking-widest">Génération Automatique</div>
                              </div>
                              <ChevronRight size={24} className="ml-auto text-slate-700 group-hover:text-clinical-teal group-hover:translate-x-1 transition-all" />
                            </button>

                            <div className="relative flex items-center gap-4 py-2">
                                <div className="h-[1px] bg-white/5 flex-1"></div>
                                <span className="text-[9px] text-slate-600 font-mono uppercase tracking-[0.4em]">Manual Selection</span>
                                <div className="h-[1px] bg-white/5 flex-1"></div>
                            </div>

                            <div className="space-y-4">
                                <div className="rounded-lg border border-white/10 bg-black/40 flex items-center pr-4 overflow-hidden focus-within:border-clinical-teal/50 transition-all">
                                    <select 
                                        className="w-full bg-transparent text-white text-sm p-4 outline-none font-display font-bold cursor-pointer uppercase tracking-wider appearance-none" 
                                        value={selectedPathology} 
                                        onChange={(e) => setSelectedPathology(e.target.value)}
                                        disabled={PATHOLOGIES.length === 0}
                                    >
                                        {PATHOLOGIES.length > 0 ? (
                                            PATHOLOGIES.map(p => <option key={p} value={p} className="bg-clinical-slate">{p}</option>)
                                        ) : (
                                            <option value="">Aucun cas disponible</option>
                                        )}
                                    </select>
                                    <ChevronDown size={18} className="text-slate-600" />
                                </div>

                                <button 
                                    onClick={() => selectedPathology && startSimulation(selectedPathology)} 
                                    disabled={!selectedPathology || isInitializing}
                                    className="w-full py-5 bg-clinical-teal text-black font-black font-display uppercase tracking-[0.2em] rounded-lg hover:bg-white hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-clinical-teal/20 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isInitializing ? 'Initialisation...' : 'Lancer la Simulation'}
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
      </div>
    );
  }

  // --- GAME UI ---
  if (scenarioStarted && phase !== 'IDLE') {
    const isRTL = language === 'ar';
    
    return (
      <div className="h-screen w-screen bg-[#090b14] overflow-hidden flex flex-col relative" dir={isRTL ? 'rtl' : 'ltr'}>
        
        <AnimatePresence mode="wait">
          {phase === 'BRIEFING' && patientState && (
            <div className="fixed inset-0 z-[100] bg-[#090b14]/95 flex items-center justify-center p-4 md:p-8 backdrop-blur-sm">
              <motion.div 
                  key="briefing-modal"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-black/40 border border-white/10 max-w-3xl w-full p-8 md:p-12 relative overflow-hidden backdrop-blur-xl"
              >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-clinical-teal via-clinical-blue to-clinical-red"></div>
              
              <div className="flex justify-between items-start mb-10">
                  <div className="space-y-1">
                      <div className="text-[10px] text-clinical-teal font-mono uppercase tracking-[0.4em] mb-2 flex items-center gap-2">
                          <Scan size={12} className="animate-pulse" /> Phase 01: Initial Briefing
                      </div>
                      <h2 className="text-3xl md:text-4xl font-black text-white font-mono tracking-tighter uppercase">
                        {t.briefingTitle}
                      </h2>
                  </div>
                  <div className="p-4 bg-clinical-teal/10 border border-clinical-teal/20">
                      <FileText className="text-clinical-teal" size={32} />
                  </div>
              </div>

              <div className="space-y-8 text-slate-300 font-sans leading-relaxed">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/5 p-6 border border-white/5">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 font-mono uppercase tracking-widest block">Identification du Sujet</span>
                    <span className="text-xl font-black text-white font-mono uppercase tracking-tight">
                      {formatPatientName(patientState.name, patientState.identitovigilanceChecked)}
                      {!patientState.identitovigilanceChecked ? ", Age: X" : `, ${patientState.age} ANS`}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[10px] font-black text-clinical-teal font-mono uppercase tracking-[0.3em] flex items-center gap-2">
                      <Activity size={14} /> {t.inspection}
                  </h3>
                  <div className="bg-black/40 p-6 border-l-2 border-clinical-teal/30 text-sm md:text-base text-slate-400 font-light leading-relaxed italic">
                    "{patientState.visualCondition}"
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                    <button 
                        onClick={() => {
                            setScenarioStarted(false);
                            setPhase('IDLE');
                        }}
                        className="w-full md:w-auto px-10 py-4 bg-white/5 text-slate-400 font-black font-mono uppercase tracking-[0.2em] hover:bg-white/10 transition-all flex items-center justify-center gap-3 border border-white/5"
                    >
                        Menu Principal
                    </button>
                    <button 
                        onClick={async () => {
                            setPhase('ACTIVE');
                            if (patientState?.complaints) {
                                speak(
                                    patientState.complaints, 
                                    patientState.gender, 
                                    patientState.vitals, 
                                    patientState.emotionalState, 
                                    patientState.painScore, 
                                    patientState.voiceParams,
                                    patientState.diagnosis,
                                    patientState.visualCondition
                                );
                            }
                        }}
                        className="w-full md:w-auto px-10 py-4 bg-clinical-teal text-black font-black font-mono uppercase tracking-[0.2em] hover:bg-white transition-all flex items-center justify-center gap-3"
                    >
                        Entrer en Simulation <ChevronRight size={18} />
                    </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

        <AnimatePresence mode="wait">
          {phase === 'TRIAGE' && (
            <TriageScreen 
              key="triage-screen" 
              onComplete={handleTriageComplete} 
              onBack={() => setPhase('ACTIVE')}
              labels={t} 
            />
          )}

          {phase === 'PRE_DEBRIEFING' && (
            <PreDebriefingScreen 
              key="pre-debriefing-screen" 
              onComplete={handlePreDebriefingComplete} 
              onBack={() => setPhase('TRIAGE')}
              labels={t} 
            />
          )}

          {phase === 'REFLECTION' && (
            <ReflectionScreen 
              key="reflection-screen" 
              onComplete={handleReflectionComplete} 
              onBack={() => setPhase('PRE_DEBRIEFING')}
              labels={t} 
            />
          )}
        </AnimatePresence>

        {/* Header - Now top level, spans full width */}
        <header className="h-16 shrink-0 border-b border-[#232942] flex items-center justify-between px-4 md:px-6 bg-[#090b14] z-40">
          <div className="flex items-center gap-6">
            {/* Logo */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 bg-clinical-teal rounded-lg flex items-center justify-center shrink-0">
                <Activity size={20} className="text-black" />
              </div>
              <span className="text-lg font-black tracking-tighter text-white uppercase hidden sm:flex">NURSESIM<span className="text-clinical-teal">ACADEMY</span></span>
            </div>
            
            <div className="hidden sm:block h-8 w-px bg-white/10 ml-4 mr-2"></div>
            
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Patient</span>
              <span className="text-sm font-black text-white uppercase tracking-tight">
                {formatPatientName(patientState?.name || '', patientState?.identitovigilanceChecked || false)} 
                {!patientState?.identitovigilanceChecked ? ", Age: X" : `, ${patientState?.age} ANS`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div 
              onClick={() => {
                setMonitorConnected(!monitorConnected);
                if (!monitorConnected) {
                    setMonitoringActivationTime(timeElapsed);
                    addLog({ source: 'PLAYER', message: "//USER - Monitoring activé manuellement", type: 'success' });
                } else {
                    addLog({ source: 'PLAYER', message: "//USER - Monitoring désactivé manuellement", type: 'info' });
                }
              }}
              className={`flex items-center gap-3 px-4 py-2 bg-[#111424] border border-[#232942] rounded-lg cursor-pointer hover:bg-[#1A1E30] transition-colors ${monitorConnected ? 'border-clinical-teal/50 bg-clinical-teal/10' : ''}`}
              title="Cliquer pour afficher/masquer le moniteur"
            >
              <div className={`w-2 h-2 rounded-full ${monitorConnected ? 'bg-clinical-teal animate-pulse shadow-[0_0_10px_#00f5d4]' : 'bg-slate-600'}`}></div>
              <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${monitorConnected ? 'text-clinical-teal' : 'text-slate-500'}`}>
                MONITORING: {monitorConnected ? 'ON' : 'OFF'}
              </span>
            </div>

            <div className="flex items-center gap-3 px-4 py-2 bg-[#111424] border border-[#232942] rounded-lg">
              <Clock size={14} className="text-clinical-teal" />
              <span className="text-sm font-mono font-bold text-white">
                {Math.floor(timeElapsed / 60)}:{String(timeElapsed % 60).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsPaused(!isPaused)}
                className="p-2 text-slate-400 hover:text-white transition-colors"
              >
                {isPaused ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <button 
                onClick={handleEndSimulation}
                className="px-4 py-2 bg-clinical-teal/10 border border-clinical-teal/20 text-clinical-teal rounded-lg hover:bg-clinical-teal/20 transition-all flex items-center gap-2 group"
                title="Générer le Rapport Final"
              >
                <FileText size={16} className="group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-widest">Rapport Final</span>
              </button>
              <button 
                onClick={handleReturnToMenu}
                className="p-2 text-clinical-red hover:text-white transition-colors"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-row min-h-0 overflow-hidden relative">
          {/* Sidebar */}
          <Sidebar 
            activeTarget={communicationTarget} 
            onTargetChange={handleSidebarAction} 
            isListening={isListening}
            isPatientSpeaking={isSpeaking}
          />
  
          <main className="flex-1 relative grid grid-cols-12 gap-2 p-2 sm:gap-4 sm:p-4 min-w-0 overflow-hidden">
            
            {/* Left Column: Monitor (Dynamic) + Journal */}
            <div className="col-span-12 md:col-span-6 flex flex-col gap-2 sm:gap-4 overflow-hidden">
                <AnimatePresence mode="popLayout">
                    {monitorConnected && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: -16 }}
                            animate={{ height: "40%", opacity: 1, marginTop: 0 }}
                            exit={{ height: 0, opacity: 0, marginTop: -16 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="glass-panel shrink-0 bg-black/95 shadow-[0_10px_30px_rgba(0,0,0,0.5)] border border-clinical-teal/30 flex flex-col overflow-hidden"
                        >
                             <div className="p-2 border-b border-white/5 flex items-center justify-between bg-white/5 shrink-0">
                               <div className="flex items-center gap-2">
                                 <Activity size={14} className="text-clinical-teal" />
                                 <span className="text-[10px] font-black text-white uppercase tracking-widest">Monitorage Clinique Overhead</span>
                               </div>
                               <button onClick={() => {
                                   setMonitorConnected(false);
                                   addLog({ source: 'PLAYER', message: "//USER - Monitoring replié", type: 'info' });
                               }} className="text-slate-500 hover:text-white transition-colors p-1">
                                    <LogOut size={14} className="rotate-90" />
                               </button>
                             </div>
                             <div className="flex-1 min-h-0 bg-black">
                               <Monitor 
                                 vitals={patientState?.vitals || INITIAL_VITALS_PLACEHOLDER} 
                                 isConnected={true}
                               />
                             </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Journal & Commandes Cliniques */}
                <div className="flex-1 bg-[#111424] border border-[#232942] rounded-xl flex flex-col overflow-hidden shadow-lg">
                   <div className="p-3 border-b border-[#232942] flex items-center justify-between bg-[#1A1E30] shrink-0">
                     <div className="flex items-center gap-2">
                       <TerminalSquare size={14} className="text-clinical-teal" />
                       <span className="text-[10px] font-black text-white uppercase tracking-widest">Journal & Commandes Cliniques</span>
                     </div>
                     <div className="flex items-center gap-2">
                       <div className="w-1.5 h-1.5 rounded-full bg-clinical-teal animate-pulse"></div>
                       <span className="text-[8px] text-slate-500 font-mono uppercase tracking-widest">Encrypted Stream</span>
                     </div>
                   </div>
                   
                   <div className="flex-1 overflow-hidden">
                     <LogPanel logs={logs} />
                   </div>
                </div>
            </div>

            {/* Right Column: Tabbed Interface (Dossier, Clinique, Paracliniques, Résumé) */}
            <div className="col-span-12 md:col-span-6 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#090b14] relative z-10 shadow-lg">
                 <RightPanel 
                     patientState={patientState} 
                     testResults={testResults} 
                     logs={logs} 
                     isbarData={isbarData}
                     onIsbarChange={handleIsbarChange}
                     onSendTransmission={handleSendTransmission}
                     onAction={(details) => handleAction('PLAYER', details)}
                     chatMessages={chatMessages}
                     isProcessing={isProcessing}
                     isSpeaking={isSpeaking}
                     language={language}
                 />
            </div>
          </main>

          {/* Floating Input Pop-up for SideBar Actions */}
          <AnimatePresence>
             {(communicationTarget === 'KEYBOARD' || communicationTarget === 'PATIENT' || communicationTarget === 'FAMILY' || communicationTarget === 'DOCTOR' || communicationTarget === 'AS') && (
                <motion.div
                   initial={{ opacity: 0, y: 10, scale: 0.95 }}
                   animate={{ opacity: 1, y: 0, scale: 1 }}
                   exit={{ opacity: 0, y: 10, scale: 0.95 }}
                   transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                   className="absolute bottom-10 left-28 z-50 w-80 md:w-96 bg-[#0c0d12]/90 backdrop-blur-xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5),0_0_20px_rgba(0,245,212,0.05)] rounded-2xl overflow-hidden"
                >
                   {/* Hardware-style header */}
                   <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between bg-black/40">
                     <div className="flex items-center gap-3">
                       <div className="w-1.5 h-1.5 rounded-full bg-clinical-teal animate-pulse shadow-[0_0_8px_rgba(0,245,212,0.8)]"></div>
                       <span className="text-[10px] font-mono font-bold uppercase text-clinical-teal tracking-[0.2em]">
                         {communicationTarget === 'PATIENT' ? 'CONSOLE_VOX :: PATIENT' :
                          communicationTarget === 'FAMILY' ? 'CONSOLE_VOX :: FAMILLE' :
                          communicationTarget === 'DOCTOR' ? 'COMMS_UP :: MÉDECIN' :
                          communicationTarget === 'AS' ? 'COMMS_UP :: AIDE-SOIGNANTE' :
                          'SYSTEM :: ACTION_LIBRE'}
                       </span>
                     </div>
                     <button 
                       onClick={() => setCommunicationTarget('NONE')} 
                       className="p-1 rounded-md text-slate-500 hover:text-white hover:bg-white/5 transition-all"
                     >
                        <X size={14} />
                     </button>
                   </div>

                   <div className="p-6">
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = e.currentTarget.querySelector('input');
                          if (input && input.value.trim()) {
                            let target = communicationTarget;
                            if (target === 'KEYBOARD' || target === 'NONE') target = 'custom';
                            handleAction(target, input.value);
                            input.value = '';
                            setCommunicationTarget('NONE'); // Close after sending
                          }
                        }} 
                        className="flex flex-col gap-6"
                      >
                        <div className="relative group">
                          <input 
                            type="text" 
                            autoFocus
                            placeholder={
                                communicationTarget === 'PATIENT' ? "Transmettre au patient..." :
                                communicationTarget === 'FAMILY' ? "Informer la famille..." :
                                communicationTarget === 'DOCTOR' ? "Consulter le médecin..." :
                                communicationTarget === 'AS' ? "Déléguer à l'AS..." :
                                "Saisir commande..."
                            }
                            className="w-full bg-black/60 border border-white/10 rounded-2xl pl-6 pr-12 py-5 text-base text-white placeholder-slate-700 focus:outline-none focus:border-clinical-teal/40 focus:bg-black/80 transition-all font-mono shadow-inner"
                            disabled={isProcessing}
                          />
                          
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            <span className="text-[8px] font-mono text-slate-800 uppercase tracking-widest hidden sm:block animate-pulse">Ready_</span>
                          </div>
                        </div>
                        
                        <div className="flex gap-3">
                           <button
                             type="button"
                             onClick={() => startVoiceRecognition(communicationTarget === 'KEYBOARD' ? 'custom' : communicationTarget)}
                             disabled={isListening || isProcessing}
                             className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-xl border font-black font-display uppercase tracking-widest text-[10px] transition-all ${
                                isListening 
                                ? 'bg-clinical-red/20 border-clinical-red text-clinical-red animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]' 
                                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                             }`}
                           >
                              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                              {isListening ? "Écoute..." : "Vocal"}
                           </button>

                           <button 
                             type="submit"
                             disabled={isProcessing}
                             className="flex-[2] py-4 bg-clinical-teal text-black font-black font-display uppercase tracking-[0.25em] rounded-xl hover:bg-white hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-xl shadow-clinical-teal/10 text-[10px]"
                           >
                              {isProcessing ? <Loader2 size={16} className="animate-spin" /> : "Exécuter"}
                              {!isProcessing && <Send size={14} />}
                           </button>
                        </div>

                        <div className="flex items-center gap-2 opacity-20">
                           <div className="h-px flex-1 bg-slate-700"></div>
                           <span className="text-[8px] font-mono uppercase tracking-[0.4em] text-slate-500">Input_Active</span>
                           <div className="h-px flex-1 bg-slate-700"></div>
                        </div>
                      </form>
                   </div>
                </motion.div>
             )}
          </AnimatePresence>

          {/* Modals */}
          <AnimatePresence>
            {showBlocNotesModal && (
              <BlocNotesModal 
                onClose={() => setShowBlocNotesModal(false)}
                onSave={setIsbarData}
                currentData={isbarData}
                labels={t}
              />
            )}
            {showReport && report && (
              <ReportModal 
                report={report} 
                onClose={() => {
                  setShowReport(false);
                  if (phase === 'REPORT') handleReturnToMenu();
                }} 
                onBack={() => {
                  setShowReport(false);
                  setPhase('REFLECTION');
                }}
                patientState={patientState}
                labels={t}
                isRTL={isRTL}
              />
            )}
            {showCharterModal && <CharterModal onClose={() => setShowCharterModal(false)} labels={t} />}
            {showSpecialistModal && (
              <SpecialistModal 
                onClose={() => setShowSpecialistModal(false)}
                onRequest={(specialty) => handleAction(specialty)}
              />
            )}
            {showPrivacyModal && <PrivacyModal onClose={() => setShowPrivacyModal(false)} labels={t} />}
            {showProfileModal && (
              <ProfileModal 
                user={user} 
                history={gameHistory} 
                onClose={() => setShowProfileModal(false)} 
                labels={t}
              />
            )}
            {apiError && (
              <ErrorModal 
                apiError={apiError}
                onDismiss={() => setApiError(null)} 
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return null;
};

export default App;
