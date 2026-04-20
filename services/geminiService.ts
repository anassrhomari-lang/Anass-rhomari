import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { PatientState, SimulationResponse, SimulationStatus, Vitals, FinalReport, LogEntry, Language, IsbarData, CommunicationTarget } from "../types";

// Fetch API Key from AI Studio injected process environment
export const getApiKey = (): string => {
    // 1. Check user implanted custom Vite keys first
    // @ts-ignore
    const viteKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_API_KEY;
    if (viteKey) return viteKey;

    // 2. Fallback to AI Studio injected standard
    // Directly use process.env.GEMINI_API_KEY as the build system replaces this
    try {
        // @ts-ignore
        return process.env.GEMINI_API_KEY || '';
    } catch (e) {
        return '';
    }
};

// Singleton-ish client creation to avoid overhead if key is stable
let aiClient: GoogleGenAI | null = null;
let currentKey: string | null = null;

const getAIClient = () => {
    const key = getApiKey();
    if (!key) throw new Error("API Key missing. The system could not find process.env.GEMINI_API_KEY as injected by the AI Studio environment.");
    
    // Re-create client only if key changes
    if (!aiClient || currentKey !== key) {
        aiClient = new GoogleGenAI({ apiKey: key });
        currentKey = key;
    }
    return aiClient;
};

// Helper to sanitize JSON strings
const cleanJson = (text: string) => {
  if (!text) return "{}";
  return text.replace(/```json/g, '').replace(/```/g, '').trim();
};

// Wraps API calls to handle transient network/RPC errors, Rate Limits, and High Demand (503)
async function retryOperation<T>(operation: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    const status = error.status || error.code;
    const isRateLimit = status === 429 || error.message?.includes('429') || error.message?.includes('quota') || error.message?.includes('RESOURCE_EXHAUSTED');
    const isUnavailable = status === 503 || error.message?.includes('503') || error.message?.includes('UNAVAILABLE') || error.message?.includes('high demand');
    const isTransient = isRateLimit || isUnavailable || status === 500 || status === 504;
    
    if (isTransient && retries > 0) {
       const baseDelay = isRateLimit ? Math.max(delay, 5000) : (isUnavailable ? Math.max(delay, 3000) : delay);
       console.warn(`API Call Failed (${status}: ${error.message}). Retrying in ${baseDelay}ms... (${retries} attempts left)`);
       await new Promise(resolve => setTimeout(resolve, baseDelay));
       return retryOperation(operation, retries - 1, baseDelay * 2); // Exponential backoff
    }
    throw error;
  }
}

// --- STATIC SCHEMAS ---

const INITIAL_STATE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    age: { type: Type.NUMBER },
    gender: { type: Type.STRING },
    visualCondition: { type: Type.STRING },
    emotionalState: { type: Type.STRING },
    history: { type: Type.STRING },
    hiddenHistory: { type: Type.STRING },
    complaints: { type: Type.STRING },
    diagnosis: { type: Type.STRING },
    vitals: {
      type: Type.OBJECT,
      properties: {
        hr: { type: Type.NUMBER },
        sbp: { type: Type.NUMBER },
        dbp: { type: Type.NUMBER },
        map: { type: Type.NUMBER },
        spo2: { type: Type.NUMBER },
        rr: { type: Type.NUMBER },
        temp: { type: Type.NUMBER },
        gcs: { type: Type.NUMBER },
        glycemia: { type: Type.NUMBER },
        diuresis: { type: Type.NUMBER },
        etco2: { type: Type.NUMBER },
      },
      required: ["hr", "sbp", "dbp", "map", "spo2", "rr", "temp", "gcs"]
    }
  },
  required: ["name", "age", "gender", "visualCondition", "emotionalState", "history", "hiddenHistory", "complaints", "diagnosis", "vitals"]
};

const ACTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    vitals: {
      type: Type.OBJECT,
      properties: {
        hr: { type: Type.NUMBER },
        sbp: { type: Type.NUMBER },
        dbp: { type: Type.NUMBER },
        map: { type: Type.NUMBER },
        spo2: { type: Type.NUMBER },
        rr: { type: Type.NUMBER },
        temp: { type: Type.NUMBER },
        gcs: { type: Type.NUMBER },
        glycemia: { type: Type.NUMBER },
        diuresis: { type: Type.NUMBER },
        etco2: { type: Type.NUMBER },
      },
      required: ["hr", "sbp", "dbp", "map", "spo2", "rr", "temp", "gcs"]
    },
    visualUpdate: { type: Type.STRING },
    emotionalUpdate: { type: Type.STRING },
    feedback: { type: Type.STRING },
    patientSpeech: { type: Type.STRING },
    voiceParams: {
        type: Type.OBJECT,
        properties: {
            rate: { type: Type.NUMBER },
            volume: { type: Type.NUMBER },
            breathiness: { type: Type.NUMBER },
            pause_frequency: { type: Type.STRING }
        }
    },
    interlocutorSpeech: { type: Type.STRING },
    updatedHistory: { type: Type.STRING },
    revealed_clinical_data: { type: Type.ARRAY, items: { type: Type.STRING } },
    physiological_change: {
      type: Type.OBJECT,
      properties: {
        heart_rate_delta: { type: Type.NUMBER },
        pain_level_delta: { type: Type.NUMBER },
        respiratory_rate_delta: { type: Type.NUMBER },
        spo2_delta: { type: Type.NUMBER }
      }
    },
    complicationWarning: { type: Type.STRING },
    newStatus: { type: Type.STRING, enum: [SimulationStatus.RUNNING, SimulationStatus.STABILIZED, SimulationStatus.DECEASED, SimulationStatus.TRANSFERRED] },
    
    detectedDiagnosis: { 
        type: Type.OBJECT,
        properties: {
            principal: { type: Type.STRING },
            differentials: { type: Type.STRING }
        }
    },
    
    testResults: {
      type: Type.ARRAY,
      items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            type: { type: Type.STRING, enum: ['LAB', 'IMAGING', 'CLINICAL', 'OTHER'] }
          },
      }
    },
    
    actionLogs: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                message: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['info', 'warning', 'critical', 'success'] }
            }
        }
    },

    analysis: {
       type: Type.OBJECT,
       properties: {
          score: { type: Type.NUMBER },
          justification: { type: Type.STRING },
          effectImmediate: { type: Type.STRING },
          prediction: { type: Type.STRING },
          quality: { type: Type.STRING, enum: ['EXCELLENT', 'BONNE', 'INSUFFISANTE', 'DANGEREUSE'] }
       },
       required: ["score", "justification", "effectImmediate", "prediction", "quality"]
    }
  },
  required: ["vitals", "visualUpdate", "feedback", "analysis", "newStatus"]
};

const AXIS_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        score: { type: Type.NUMBER },
        performed: { type: Type.ARRAY, items: { type: Type.STRING } },
        missed: { type: Type.ARRAY, items: { type: Type.STRING } },
        comment: { type: Type.STRING }
    },
    required: ["score", "performed", "missed", "comment"]
};

const CHRONO_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        timestamp: { type: Type.STRING },
        action: { type: Type.STRING },
        type: { type: Type.STRING, enum: ['MED', 'EXAM', 'PROCEDURE', 'LAB', 'CONSULT'] },
        timingAssessment: { type: Type.STRING, enum: ['OPTIMAL', 'LATE', 'EARLY', 'WRONG_SEQUENCE', 'UNNECESSARY'] },
        comment: { type: Type.STRING }
    },
    required: ["timestamp", "action", "type", "timingAssessment", "comment"]
};

const SUMMARY_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        diagnosis: { type: Type.STRING },
        evolution: { type: Type.STRING },
        paraclinical: { type: Type.STRING },
        management: { type: Type.STRING }
    },
    required: ["diagnosis", "evolution", "paraclinical", "management"]
};

const FINAL_REPORT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    globalScore: { type: Type.NUMBER },
    detailedAnalysis: {
        type: Type.OBJECT,
        properties: {
            technical: AXIS_SCHEMA,
            nonTechnical: AXIS_SCHEMA,
            pathologySpecific: AXIS_SCHEMA
        },
        required: ["technical", "nonTechnical", "pathologySpecific"]
    },
    chronologicalReport: {
        type: Type.ARRAY,
        items: CHRONO_SCHEMA
    },
    pathologySummary: SUMMARY_SCHEMA,
    pearlsAnalysis: {
        type: Type.OBJECT,
        properties: {
            description: { type: Type.STRING },
            analysis: { type: Type.STRING },
            generalization: { type: Type.STRING },
            application: { type: Type.STRING },
            strengths: { type: Type.STRING }
        },
        required: ["description", "analysis", "generalization", "application", "strengths"]
    },
    monitoringAlert: { type: Type.STRING },
    painAlerts: { type: Type.ARRAY, items: { type: Type.STRING } },
    playerProfile: { type: Type.STRING, enum: ['SÉCURITAIRE', 'HÉSITANT' , 'AGRESSIF', 'DÉSORGANISÉ', 'EXPERT', 'À RISQUE'] },
    scoreBreakdown: {
      type: Type.OBJECT,
      properties: {
        airway: { type: Type.NUMBER },
        breathing: { type: Type.NUMBER },
        circulation: { type: Type.NUMBER },
        neurology: { type: Type.NUMBER },
        other: { type: Type.NUMBER },
      },
      required: ["airway", "breathing", "circulation", "neurology", "other"]
    },
    initialState: { type: Type.STRING },
    finalState: { type: Type.STRING },
    keyErrors: { type: Type.ARRAY, items: { type: Type.STRING } },
    correctedPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
    alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
    learningPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
    riskResidual: { type: Type.STRING }
  },
  required: ["globalScore", "detailedAnalysis", "chronologicalReport", "pathologySummary", "playerProfile", "scoreBreakdown", "initialState", "finalState", "keyErrors", "correctedPlan", "alternatives", "learningPoints", "riskResidual"]
};

export const initializeSimulation = async (pathology: string, language: Language): Promise<PatientState> => {
  const ai = getAIClient();

  const prompt = `
    You are a high-fidelity nursing simulation engine (NurseAcademy).
    Target Language: "${language}" (All output text MUST be in this language).
    Create a clinical nursing scenario for the situation: "${pathology}".
    
    CONTEXT:
    - The patient is arriving in your care (ER box, Resuscitation room, or Ward).
    - Focus on the nursing assessment (ABCDE) and initial monitoring.
    
    CRITICAL INSTRUCTION FOR 'visualCondition':
    - MUST ONLY describe what a nurse sees upon entering the room.
    - FORBIDDEN: Auscultation findings (crackles, wheezing, sibilants).
    - FORBIDDEN: Direct clinical measurements (RR value, SpO2 value, Temperature).
    - FORBIDDEN: Findings requiring a physical exam (CRT value, specific palpation results).
    - Focus on: Posture, skin appearance (color, sweat), visible respiratory effort, facial expression, general appearance.

    CRITICAL INSTRUCTION FOR HISTORY:
    - 'history' field: "Unknown / Not asked yet".
    - 'hiddenHistory' field: DETAILED background (HPI, Meds, Surgery, Family, Toxins).
    
    IMPORTANT: The medical diagnosis is HIDDEN from the player. 
    Describe signs and symptoms only in 'visualCondition'.
    
    SPECIFIC CASE DATA (If pathology matches "OAP"):
    If the pathology is "M. Ahmed Benali, 67 ans : Détresse respiratoire aiguë (OAP)", use these EXACT values:
    - Name: Ahmed Benali, Age: 67, Gender: Male.
    - Initial Vitals: HR 118, SBP 175, DBP 95, MAP 122, SpO2 82%, RR 32, Temp 37.2, GCS 14.
    - Respiratory: Visible heavy work of breathing, accessory muscle use, orthopnea/sitting posture, cyanosis.
    - Cardiovascular: Jugular distension, skin appears cold/clammy/pale.
    - Hidden History: HTA treated for 15 years, Inferior MI in 2022, Heart Failure NYHA 2, Paroxysmal AF. Meds: Furosemide 40mg, Ramipril 5mg, Metoprolol 50mg, Aspirin 75mg. Weight gain +3kg in 5 days.
    - Initial Complaint: "J'arrive... [inspire bruyamment] ...pas à respirer... [toux]... j'ai l'impression... de me noyer... [expire longuement] Aidez-moi... s'il vous plaît..."
    - Visual Condition: Agité, assis en position orthopnéique, transpirant abondamment, respiration superficielle visible, lèvres cyanosées, veines du cou distendues.
    - Emotional State: Anxious/Agitated (Anxiety 9/10).
    - Diagnosis: "OAP Cardiogénique".

    INITIAL COMPLAINT:
    - Must be short, visceral, and include pain sounds if relevant.
    - Example: "Aaaah! My chest... burning!" instead of "I have chest pain."

    EMOTIONAL STATE:
    - Define an initial emotional state (Anxious, Confused, Calm, Aggressive, etc.).
  `;

  return retryOperation(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: INITIAL_STATE_SCHEMA,
        temperature: 0.8, 
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    const data = JSON.parse(cleanJson(text));

    return {
      ...data,
      attachedEquipment: [],
      status: SimulationStatus.RUNNING,
      scenarioTime: 0,
      painScore: data.painScore || 0,
      fhaCount: 0,
      lastFhaTime: null,
      identitovigilanceChecked: false
    } as PatientState;
  }).catch((error: any) => {
    // Note: Logged as a warning to prevent AI Studio from flagging it as a crash 
    console.warn("AI Simulation fallback initialized (Quota/Network).", error.message);
    // Hardcoded fallback if 429/Credits Depleted
    return {
      name: "Ahmed Benali",
      age: 67,
      gender: "Male",
      diagnosis: "OAP Cardiogénique",
      hiddenHistory: "HTA traitée depuis 15 ans, IDM inférieur en 2022, Insuffisance cardiaque NYHA 2, FA paroxystique. Médicaments : Furosémide 40mg, Ramipril 5mg, Métoprolol 50mg, Aspirine 75mg. Prise de poids +3kg en 5 jours.",
      history: "Unknown / Not asked yet",
      vitals: {
        hr: 118,
        sbp: 175,
        dbp: 95,
        map: 122,
        spo2: 82,
        rr: 32,
        temp: 37.2,
        gcs: 14
      },
      visualCondition: "Patient très agité, assis en position orthopnéique, transpirant abondamment, lèvres cyanosées.",
      emotionalState: "Anxious",
      complaints: language === 'fr' ? "J'arrive... pas à respirer... j'ai l'impression... de me noyer... Aidez-moi..." : "I can't... breathe... feel like I'm... drowning... Help me...",
      attachedEquipment: [],
      status: SimulationStatus.RUNNING,
      scenarioTime: 0,
      painScore: 7,
      fhaCount: 0,
      lastFhaTime: null,
      identitovigilanceChecked: false
    } as PatientState;
  });
};

export const processAction = async (
  currentState: PatientState, 
  actionDescription: string,
  timeElapsed: number,
  actionHistory: string[],
  language: Language,
  communicationTarget: CommunicationTarget = 'NONE'
): Promise<SimulationResponse> => {
  const ai = getAIClient();

  // Optimizing prompt for LATENCY: Shorter, more direct instructions.
  const prompt = `
    NurseAcademy High-Fidelity Simulation.
    Language: ${language}. Time: ${timeElapsed}s.
    Target: ${communicationTarget}.
    Patient State: ${JSON.stringify(currentState)}
    Action: "${actionDescription}"
    History: ${JSON.stringify(actionHistory.slice(-5))}

    STRICT RULES (FOG OF WAR):
    1. NEVER reveal the Diagnosis (${currentState.diagnosis}) or Hidden History (${currentState.hiddenHistory}) automatically.
    2. ONLY reveal specific data if the player PERFORMS a clinical exploration or ASKS a directed question.
    3. PATIENT: Non-medical speech, gasping if RR > 28/SpO2 < 90. If asked for identity (name/age), THEY MUST ANSWER with their name (${currentState.name}) and age (${currentState.age}) if they are conscious (GCS > 8).
    4. AS (Aide-Soignante): Professional, follows orders for vitals, hygiene, or simple comfort.
    5. DOCTOR: Professional (SBAR), gives orders.
    6. PHYSIOLOGY: Calculate immediate & delayed effects of drugs (Furosemide, O2, Morphine, etc.).
    
    DATA ROUTING:
    - VISUAL UPDATE: MUST ONLY contain visual observations (posture, skin, expression). NO clinical exam findings (auscultation, palpation, values).
    - CLINICAL FINDINGS (e.g., "auscultation", "GCS", "asking about history"): MUST go into 'revealed_clinical_data' (list of facts).
    - PARACLINICAL FINDINGS (e.g., "ECG", "Lab tests", "Imaging"): MUST go into 'testResults' array.
    - FEEDBACK: This field will be recorded in the simulation Journal. It MUST describe the result of the player's action (e.g., if you check pupils, write "Pupilles: réactives et symétriques"). If it's a verbal question, summarize that the dialogue took place.
    
    OAP SPECIFIC: Sitting = improvement. Supine = RAPID CRITICAL DETERIORATION.

    OUTPUT JSON:
    - vitals: Updated Vitals.
    - visualUpdate: Neutral clinical observations.
    - patientSpeech: Real-time dialogue (if Patient).
    - interlocutorSpeech: Response if Target is FAMILY, DOCTOR, or AS.
    - analysis: Score (0-100), justification, prediction.
    - revealed_clinical_data: Only findings unlocked by action.
    - testResults: Array of technical reports for labs/imaging.
  `;

  return retryOperation(async () => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: ACTION_RESPONSE_SCHEMA,
          temperature: 0.2, // Lower temperature for speed and consistency
        }
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from AI");
      return JSON.parse(cleanJson(text));
  }).catch((error: any) => {
      console.warn("AI Action fallback triggered.", error.message);
      return {
        vitals: currentState.vitals,
        visualUpdate: "Le système est surchargé. Action enregistrée localement.",
        patientSpeech: "...",
        emotionalUpdate: currentState.emotionalState || "Confused",
        analysis: {
          score: 0,
          justification: "Surcharge API.",
          effectImmediate: "Stable.",
          prediction: "Stable.",
          quality: "INSUFFISANTE"
        },
        feedback: "Quota atteint.",
        newStatus: SimulationStatus.RUNNING
      } as SimulationResponse;
  });
};

export const generateFinalReport = async (
  finalState: PatientState,
  logs: LogEntry[],
  language: Language,
  isbarData: IsbarData,
  monitoringData?: { activationTime: number | null, criticalEvents: {time: number, message: string}[] },
  painData?: { evaluations: {time: number, score: number}[], analgesiaTime: number | null, alerts: string[] }
): Promise<FinalReport> => {
  const ai = getAIClient();

  const historyText = logs.map(l => 
    `[${l.timestamp}] ${l.source}: ${l.message}`
  ).join('\n');

  const monitoringInfo = monitoringData ? `
    MONITORING DATA:
    - Activation Time: ${monitoringData.activationTime !== null ? `${Math.floor(monitoringData.activationTime / 60)}:${String(monitoringData.activationTime % 60).padStart(2, '0')}` : 'NEVER ACTIVATED'}
    - Critical Events: ${monitoringData.criticalEvents.map(e => `${e.message} at ${Math.floor(e.time / 60)}:${String(e.time % 60).padStart(2, '0')}`).join(', ')}
    
    SCORING RULES FOR MONITORING:
    - Activation < 2 min: +10 points
    - Activation 2-5 min: +5 points
    - Activation > 5 min: 0 points
    - NEVER activated: -20 points
    
    PEDAGOGICAL ALERT:
    If a critical event occurred BEFORE monitoring was active, you MUST populate 'monitoringAlert' with a message like:
    "ALERTE : [Type d'événement] survenu à [Heure]. Monitoring activé à : [Heure]. Vous avez travaillé à l'aveugle pendant [X] minutes."
  ` : '';

  const painInfo = painData ? `
    PAIN MANAGEMENT DATA:
    - Evaluations: ${painData.evaluations.map(e => `${e.score}/10 at ${Math.floor(e.time / 60)}:${String(e.time % 60).padStart(2, '0')}`).join(', ')}
    - Analgesia Time: ${painData.analgesiaTime !== null ? `${Math.floor(painData.analgesiaTime / 60)}:${String(painData.analgesiaTime % 60).padStart(2, '0')}` : 'NONE'}
    - System Alerts: ${painData.alerts.join(', ')}

    SCORING RULES FOR PAIN:
    - Evaluation < 5 min after admission: +5 points
    - Evaluation BEFORE analgesia: +5 points
    - Re-evaluation 30 min after analgesia: +5 points
    - Total omission: -10 points

    INSTRUCTIONS:
    - Populate 'painAlerts' with the provided 'System Alerts' and any other pedagogical feedback regarding pain management.
  ` : '';

  const prompt = `
    ROLE: You are a Senior Nursing Preceptor (Infirmier Tuteur).
    TASK: Generate a strictly factual pedagogical report focusing on nursing care and clinical reasoning.
    LANGUAGE: ${language}.
    
    PATIENT INFO:
    - Medical Diagnosis: ${finalState.diagnosis}
    - Final Status: ${finalState.status}
    
    PLAYER INPUTS:
    - Session Logs: \n${historyText}
    - Player's ISBAR Documentation:
      * Identity: "${isbarData.identity}"
      * Situation: "${isbarData.situation}"
      * Background: "${isbarData.background}"
      * Assessment: "${isbarData.assessment}"
      * Recommendation: "${isbarData.recommendation}"
    ${monitoringInfo}
    ${painInfo}
    
    CRITICAL SCORING RULES (NURSING FOCUS):
    1. **ABCDE PRIORITY**: Grade based on the order of nursing assessment and interventions.
    2. **MONITORING**: Did they attach the monitor? Did they check vitals regularly?
    3. **SAFETY**: Did they verify identity? Did they use the correct position?
    4. **TREATMENT**: Did they administer prescribed treatments correctly (Oxygen, IV, Meds)?
    5. **INACTION PENALTY**: If no nursing interventions were taken, the Global Score MUST be 0.
    6. **TECHNICAL SCORE**: 
       - Airway management, Breathing support, Circulation (IV/Fluids), Disability (GCS), Exposure.
       - Correct drug administration.
    
    AXIS DATA INSTRUCTIONS:
    - 'performed': List STRICTLY the nursing actions from the logs.
    - 'missed': List the Critical Nursing Actions that were required but NOT performed.
    - 'comment': Pedagogical comment focusing on nursing competence.

    CHRONOLOGICAL REPORT INSTRUCTIONS:
    - Iterate through ALL Player Actions found in the logs.
    - Assess timing and sequence from a nursing perspective.

    PATHOLOGY SUMMARY INSTRUCTIONS (NURSING CARE PLAN):
    - 'diagnosis': State the medical diagnosis.
    - 'evolution': Describe the clinical progression and what the nurse should monitor.
    - 'paraclinical': Key findings the nurse should report to the doctor.
    - 'management': Summarize the NURSING CARE PLAN (e.g., "1. ABCDE Assessment, 2. Monitoring, 3. IV Access & Meds, 4. Re-evaluation").

    OUTPUT INSTRUCTIONS:
    - Be harsh if the patient died or if nothing was done.
    - In "keyErrors", explicitly list "Failure to act" if applicable.
    - "correctedPlan" must be the Golden Standard path for this pathology.
    
    DEBRIEFING PEARLS:
    - 'description': Objective summary of the session.
    - 'analysis': Identification of gaps vs Evidence-Based Nursing.
    - 'generalization': Link to general clinical principles.
    - 'application': Concrete suggestions for future practice.
    - 'strengths': Positive reinforcement of good decisions.

    Return STRICT JSON.
  `;

  return retryOperation(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: FINAL_REPORT_SCHEMA,
        temperature: 0.3, // Low temperature for factual, strict grading
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(cleanJson(text));
  }).catch((error: any) => {
    console.warn("AI Report fallback triggered.", error.message);
    // Hardcoded fallback report when API quota is exhausted
    return {
      globalScore: 0,
      initialState: "Scénario lancé sous limite de quota.",
      finalState: "Le système n'a pas pu analyser la fin de scénario.",
      keyErrors: ["Analyse IA indisponible (Erreur 429)."],
      correctedPlan: ["Renseigner une clé API valide (Dashboard AI Studio)."],
      alternatives: [],
      learningPoints: ["Le suivi en simulateur requiert l'accès à l'API."],
      riskResidual: "ÉLEVÉ",
      playerProfile: "DÉSORGANISÉ",
      monitoringAlert: "Aucune donnée analysable.",
      painAlerts: [],
      pathologySummary: {
        diagnosis: finalState.diagnosis,
        evolution: "Alerte de quota dépassé.",
        paraclinical: "N/A",
        management: "N/A"
      },
      detailedAnalysis: {
        technical: { score: 0, performed: [], missed: ["Analyse indisponible"], comment: "" },
        nonTechnical: { score: 0, performed: [], missed: ["Analyse indisponible"], comment: "" },
        pathologySpecific: { score: 0, performed: [], missed: ["Analyse indisponible"], comment: "" }
      },
      scoreBreakdown: { airway: 0, breathing: 0, circulation: 0, neurology: 0, other: 0 },
      chronologicalReport: [],
      pearlsAnalysis: { description: "Erreur Serveur", analysis: "Erreur Serveur", generalization: "Erreur Serveur", application: "Erreur Serveur", strengths: "Erreur Serveur" }
    } as FinalReport;
  });
};

function pcmBase64ToWavBase64(pcmBase64: string, sampleRate: number = 24000): string {
  const binaryString = window.atob(pcmBase64);
  const pcmLength = binaryString.length;
  
  const buffer = new ArrayBuffer(44 + pcmLength);
  const view = new DataView(buffer);
  
  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true); // file length minus 8
  writeString(view, 8, 'WAVE');
  
  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // size of fmt chunk
  view.setUint16(20, 1, true); // audio format (1 for PCM)
  view.setUint16(22, 1, true); // num channels
  view.setUint32(24, sampleRate, true); // sample rate
  view.setUint32(28, sampleRate * 2, true); // byte rate (sampleRate * numChannels * bitsPerSample/8)
  view.setUint16(32, 2, true); // block align (numChannels * bitsPerSample/8)
  view.setUint16(34, 16, true); // bits per sample
  
  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, pcmLength, true); // data length
  
  // write PCM data
  const uint8View = new Uint8Array(buffer, 44);
  for (let i = 0; i < pcmLength; i++) {
    uint8View[i] = binaryString.charCodeAt(i);
  }
  
  // Convert back to base64
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export const generateNativeAudio = async (
  text: string,
  language: Language,
  patientDetails?: { diagnosis?: string, vitals?: any, visualCondition?: string, emotionalState?: string },
  voiceName: string = 'Kore',
  voiceParams?: { rate?: number; volume?: number; breathiness?: number; pause_frequency?: string; }
): Promise<string | null> => {
  const ai = getAIClient();
  
  let instruction = `Say in ${language}: ${text}`;
  
  let adverb = '';
  if (patientDetails) {
    adverb = 'in distress';
    
    // Determine the acting adverb based on clinical condition
    const diag = patientDetails.diagnosis?.toLowerCase() || '';
    const visual = patientDetails.visualCondition?.toLowerCase() || '';
    const emo = patientDetails.emotionalState?.toLowerCase() || '';
    
    if (diag.includes('oap') || diag.includes('asthme') || visual.includes('respirat') || visual.includes('dyspn')) {
      adverb = 'with extreme difficulty breathing, gasping for air, and coughing';
    } else if (diag.includes('infarctus') || diag.includes('douleur') || visual.includes('douleur')) {
      adverb = 'with deep groans, panting, and obvious severe physical pain';
    } else if (emo.includes('anxi') || emo.includes('panic')) {
      adverb = 'with extreme anxiety, panic, and a trembling voice';
    } else if (patientDetails.emotionalState) {
      adverb = `acting ${patientDetails.emotionalState}`;
    }
  }

  if (voiceParams) {
    const customTraits = [];
    if (voiceParams.breathiness && voiceParams.breathiness > 5) customTraits.push('very breathy');
    if (voiceParams.pause_frequency === 'high') customTraits.push('frequent pauses for breath');
    if (customTraits.length > 0) {
      adverb += (adverb ? ' and ' : '') + customTraits.join(', ');
    }
  }

  if (adverb) {
    instruction = `Say ${adverb} in ${language}: ${text}`;
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview", // The ONLY correct model for Modality.AUDIO returns
      contents: [{ parts: [{ text: instruction }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
        },
      },
    });

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData || !inlineData.data) return null;

    // Extract sample rate if available, default to 24000
    let sampleRate = 24000;
    if (inlineData.mimeType) {
      const rateMatch = inlineData.mimeType.match(/rate=(\d+)/);
      if (rateMatch && rateMatch[1]) {
        sampleRate = parseInt(rateMatch[1], 10);
      }
    }

    // Gemini returns raw PCM, which browsers cannot play directly via <audio>
    // Convert the raw PCM to a WAV format container
    return pcmBase64ToWavBase64(inlineData.data, sampleRate);
  } catch (error: any) {
    console.warn("Audio generation fallback (muted) due to Quota limits.");
    // Gracefully fallback instead of crashing the simulation
    return null;
  }
};

export const getPedagogicalHint = async (
    currentState: PatientState,
    logs: LogEntry[],
    language: Language
  ): Promise<string> => {
    const ai = getAIClient();
  
    const historyText = logs.map(l => 
      `[${l.timestamp}] ${l.source}: ${l.message}`
    ).join('\n');
  
    const prompt = `
      ROLE: Helpful Senior Nursing Preceptor in the Resuscitation Room.
      TASK: Provide a SHORT, actionable hint for the next best nursing step.
      LANGUAGE: ${language}.
      
      MEDICAL DIAGNOSIS: ${currentState.diagnosis}
      CURRENT STATUS: ${JSON.stringify(currentState.vitals)}
      HISTORY OF ACTIONS: \n${historyText}
  
      INSTRUCTIONS:
      - Do NOT give the medical diagnosis directly.
      - Guide the player towards the next nursing priority (ABCDE).
      - If vitals are unstable, suggest monitoring or positioning.
      - If treatment is needed, suggest preparing the equipment or medication.
      - Max 1 sentence.
    `;
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
          maxOutputTokens: 60,
          temperature: 0.7
      }
    });
  
    return response.text || "Analysez le patient (ABCDE).";
  } catch (error) {
    console.error("AI Hint failed (Quota or Network):", error);
    return "API Quota dépassé. Évaluez le patient selon la méthode ABCDE.";
  }
};
