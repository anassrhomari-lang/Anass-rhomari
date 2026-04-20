
export type Language = 'fr' | 'en' | 'es' | 'ar';

export type GameMode = 'EVALUATION' | 'TRAINING';

export type SimulationPhase = 'IDLE' | 'BRIEFING' | 'ACTIVE' | 'TRIAGE' | 'PRE_DEBRIEFING' | 'REFLECTION' | 'REPORT';

export type CommunicationTarget = 'PATIENT' | 'FAMILY' | 'DOCTOR' | 'AS' | 'NONE';

export interface Vitals {
  hr: number;
  sbp: number; // Systolic BP
  dbp: number; // Diastolic BP
  map: number; // Mean Arterial Pressure
  spo2: number;
  rr: number; // Respiratory Rate
  temp: number;
  gcs: number; // Glasgow Coma Scale
  glycemia?: number; // mmol/L or mg/dL
  diuresis?: number; // ml/h
  etco2?: number; // mmHg
}

export enum SimulationStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  STABILIZED = 'STABILIZED',
  DECEASED = 'DECEASED',
  TRANSFERRED = 'TRANSFERRED'
}

export interface ActionAnalysis {
  score: number; // 0-100
  justification: string;
  effectImmediate: string;
  prediction: string; // T+5, T+10 prediction
  quality: 'EXCELLENT' | 'BONNE' | 'INSUFFISANTE' | 'DANGEREUSE';
}

export interface TestResult {
  id: string;
  timestamp: string;
  title: string; // e.g., "Gaz du Sang", "Radio Thorax"
  content: string; // The report or values
  type: 'LAB' | 'IMAGING' | 'CLINICAL' | 'OTHER';
}

export interface PatientState {
  name: string;
  age: number;
  gender: string;
  vitals: Vitals;
  visualCondition: string; // What the player sees
  emotionalState: string; // e.g., "Anxieux", "Confus", "Calme"
  history: string; // What the player KNOWS (revealed)
  hiddenHistory: string; // The FULL truth (hidden initially)
  complaints: string; // What the patient says
  attachedEquipment: string[];
  diagnosis: string; // HIDDEN from player
  painScore: number; // 0-10, HIDDEN from player
  fhaCount: number;
  lastFhaTime: number | null;
  identitovigilanceChecked: boolean;
  status: SimulationStatus;
  scenarioTime: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: 'SYSTEM' | 'PLAYER' | 'PATIENT' | 'MONITOR' | 'MENTOR' | 'SPECIALIST';
  message: string;
  type: 'info' | 'warning' | 'critical' | 'success' | 'hint';
  analysis?: ActionAnalysis; // Optional analysis for player actions
}

export interface IsbarData {
  identity: string;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}

export interface DiagnosisData {
  principal: string;
  differentials: string;
}

export interface SimulationResponse {
  vitals: Vitals;
  visualUpdate: string;
  emotionalUpdate?: string; // NEW: Emotional state change
  feedback: string; // Pedagogical text
  analysis: ActionAnalysis;
  patientSpeech?: string;
  voiceParams?: {
    rate?: number;
    volume?: number;
    breathiness?: number;
    pause_frequency?: string;
  };
  interlocutorSpeech?: string; // Speech from Family or Doctor
  testResults?: { title: string; content: string; type: 'LAB' | 'IMAGING' | 'CLINICAL' | 'OTHER' }[]; // Changed to Array
  actionLogs?: { message: string; type: 'info' | 'warning' | 'critical' | 'success' }[]; // Changed to Array
  complicationWarning?: string;
  newStatus: SimulationStatus;
  updatedHistory?: string; // To update the visible history panel
  revealed_clinical_data?: string[]; // NEW: Data unlocked by the question
  physiological_change?: {
    heart_rate_delta?: number;
    pain_level_delta?: number;
    respiratory_rate_delta?: number;
    spo2_delta?: number;
  };
  detectedDiagnosis?: { // New: Structured detection
      principal?: string;
      differentials?: string;
  }; 
}

export interface AxisAnalysis {
  score: number; // 0-100
  performed: string[]; // Ce qui a été réellement fait (basé sur les logs)
  missed: string[]; // Ce qui n'a pas été fait (Attendu)
  comment: string; // Commentaire global sur cet axe
}

export interface ChronologicalAction {
  timestamp: string;
  action: string;
  type: 'MED' | 'EXAM' | 'PROCEDURE' | 'LAB' | 'CONSULT';
  timingAssessment: 'OPTIMAL' | 'LATE' | 'EARLY' | 'WRONG_SEQUENCE' | 'UNNECESSARY';
  comment: string; // Critique spécifique (ex: "Fait trop tard", "Aurait dû être fait avant l'intubation")
}

export interface PathologySummary {
  diagnosis: string;
  evolution: string; // Description de l'évolution du cas
  paraclinical: string; // Synthèse des examens clés
  management: string; // Synthèse de la prise en charge idéale
}

export interface PearlsAnalysis {
  description: string; // Objective description of what happened
  analysis: string; // Identification of gaps vs Evidence-Based Nursing
  generalization: string; // Link to general clinical principles
  application: string; // Concrete suggestions for future practice
  strengths: string; // Positive reinforcement
}

export interface FinalReport {
  id?: string; // For saved games
  date?: string; // For saved games
  pathologyName?: string; // For saved games
  globalScore: number;
  detailedAnalysis: {
    technical: AxisAnalysis;      // Hard Skills
    nonTechnical: AxisAnalysis;   // Soft Skills (Communication, Explication)
    pathologySpecific: AxisAnalysis; // Disease mastery
  };
  chronologicalReport: ChronologicalAction[]; 
  pathologySummary: PathologySummary; 
  pearlsAnalysis?: PearlsAnalysis; // NEW: PEARLS Debrief
  monitoringAlert?: string; // NEW: Pedagogical alert for delayed monitoring
  painAlerts?: string[]; // NEW: Pedagogical alerts for pain management
  fhaAlerts?: string[]; // NEW: Pedagogical alerts for hygiene
  identitovigilanceAlerts?: string[]; // NEW: Pedagogical alerts for identity check
  playerProfile: 'SÉCURITAIRE' | 'HÉSITANT' | 'AGRESSIF' | 'DÉSORGANISÉ' | 'EXPERT' | 'À RISQUE';
  scoreBreakdown: {
    airway: number;
    breathing: number;
    circulation: number;
    neurology: number;
    other: number;
  };
  initialState: string;
  finalState: string;
  keyErrors: string[];
  correctedPlan: string[]; // Step by step
  alternatives: string[];
  learningPoints: string[];
  riskResidual: 'FAIBLE' | 'MODÉRÉ' | 'ÉLEVÉ';
}

export interface SavedGame {
  id: string;
  timestamp: number;
  pathology: string;
  score: number;
  report: FinalReport;
  patientName: string;
}
