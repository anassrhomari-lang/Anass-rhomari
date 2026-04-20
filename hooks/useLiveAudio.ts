import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { PatientState, Language } from '../types';

export const useLiveAudio = (
    apiKey: string,
    patientState: PatientState | null,
    language: Language,
    onTranscript: (speaker: 'user' | 'patient', text: string) => void
) => {
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    
    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const sessionRef = useRef<any>(null);
    
    // Audio playback queue
    const playbackTimeRef = useRef<number>(0);

    const initAudioContext = () => {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 24000,
            });
            playbackTimeRef.current = audioContextRef.current.currentTime;
        }
    };

    const playPCMAudio = (base64PCM: string) => {
        if (!audioContextRef.current) return;
        
        const binaryString = window.atob(base64PCM);
        const pcmLength = binaryString.length;
        const audioBuffer = audioContextRef.current.createBuffer(1, pcmLength / 2, 24000);
        const channelData = audioBuffer.getChannelData(0);

        for (let i = 0; i < pcmLength / 2; i++) {
            const index = i * 2;
            const  b1 = binaryString.charCodeAt(index);
            const b2 = binaryString.charCodeAt(index + 1);
            // Little endian 16-bit
            let int16 = b1 + (b2 << 8);
            if (int16 >= 0x8000) int16 -= 0x10000;
            channelData[i] = int16 / 0x8000;
        }

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        
        const startTime = Math.max(audioContextRef.current.currentTime, playbackTimeRef.current);
        source.start(startTime);
        playbackTimeRef.current = startTime + audioBuffer.duration;
    };

    const convertFloat32ToPCM16 = (buffer: Float32Array): string => {
        const pcmData = new Int16Array(buffer.length);
        for (let i = 0; i < buffer.length; i++) {
            const s = Math.max(-1, Math.min(1, buffer[i]));
            pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        
        const bytes = new Uint8Array(pcmData.buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    };

    const connect = useCallback(async () => {
        if (!apiKey || isConnected || isConnecting) return;
        setIsConnecting(true);

        try {
            initAudioContext();
            
            const ai = new GoogleGenAI({ apiKey });
            
            const diag = patientState?.diagnosis || 'Unknown';
            const complaints = patientState?.complaints || '';
            const history = patientState?.history || '';
            
            const systemInstruction = `
                You are playing the role of a patient in a medical simulation.
                Language: ${language}
                Your Diagnosis (keep it natural, don't use medical terms): ${diag}
                Your complaints: ${complaints}
                Your medical history: ${history}
                Behave naturally, show appropriate emotions, and react specifically to what the nurse says.
                Keep your answers short and conversational.
            `;

            const sessionPromise = ai.live.connect({
                model: "gemini-3.1-flash-live-preview",
                config: {
                    responseModalities: [Modality.AUDIO],
                    systemInstruction,
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } },
                    },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {}
                },
                callbacks: {
                    onopen: async () => {
                        console.log("Live API connected");
                        setIsConnected(true);
                        setIsConnecting(false);

                        // Capture Microphone
                        try {
                            const stream = await navigator.mediaDevices.getUserMedia({ audio: {
                                sampleRate: 16000,
                                channelCount: 1,
                                echoCancellation: true,
                                noiseSuppression: true,
                            } });
                            
                            mediaStreamRef.current = stream;
                            
                            // Check if context exists and is not closed before trying to create a source
                            if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
                                console.warn("Audio Context closed before microphone access was granted");
                                return;
                            }

                            const source = audioContextRef.current.createMediaStreamSource(stream);
                            processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                            
                            processorRef.current.onaudioprocess = (e) => {
                                if (!audioContextRef.current || audioContextRef.current.state === 'suspended') return;
                                
                                const inputData = e.inputBuffer.getChannelData(0);
                                
                                // Downsample to 16000 if context is 24000 (Very basic skipping, ideally use a proper resampler)
                                // Since we asked for sampleRate: 16000 in getUserMedia, the browser might already provide it,
                                // but AudioContext is running at 24000. So inputData is 24000Hz.
                                // Quick downsample 24k -> 16k is taking 2 samples out of every 3
                                const downsampled = new Float32Array(Math.floor(inputData.length * 16000 / 24000));
                                let idx = 0;
                                for (let i = 0; i < inputData.length; i += 3) {
                                    downsampled[idx++] = inputData[i];
                                    if (i + 1 < inputData.length) downsampled[idx++] = inputData[i + 1];
                                }
                                
                                const pcmBase64 = convertFloat32ToPCM16(downsampled);
                                
                                sessionPromise.then(session => {
                                    try {
                                        session.sendRealtimeInput({
                                            audio: {
                                                data: pcmBase64,
                                                mimeType: 'audio/pcm;rate=16000'
                                            }
                                        });
                                    } catch(err) { console.warn("Send audio error:", err); }
                                });
                            };
                            
                            source.connect(processorRef.current);
                            processorRef.current.connect(audioContextRef.current.destination);
                            
                        } catch (err) {
                            console.warn("Mic warning (possibly denied or context closed):", err);
                            setIsConnecting(false);
                            // We still keep the connection open even if mic fails so they can hear at least
                        }
                    },
                    onmessage: (msg: LiveServerMessage) => {
                        // Handle Audio
                        const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio) {
                            playPCMAudio(base64Audio);
                        }
                        
                        // Handle Interruption
                        if (msg.serverContent?.interrupted) {
                            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                                // Reset playback time to flush queue
                                playbackTimeRef.current = audioContextRef.current.currentTime;
                            }
                        }

                        // Handle Transcripts
                        if (msg.serverContent?.modelTurn?.parts?.[0]?.text) {
                            // Model text
                            onTranscript('patient', msg.serverContent.modelTurn.parts[0].text);
                        }
                    },
                    onclose: () => {
                        console.log("Live API closed by server");
                        disconnect();
                    },
                    onerror: (err: any) => {
                        console.warn("Live API warning (Quota/Network):", err.message || err);
                        disconnect();
                    }
                }
            });

            sessionRef.current = sessionPromise;

        } catch (error) {
            console.error(error);
            setIsConnecting(false);
            setIsConnected(false);
        }
    }, [apiKey, isConnected, isConnecting, patientState, language, onTranscript]);

    const disconnect = useCallback(() => {
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(console.error);
            audioContextRef.current = null;
        }
        if (sessionRef.current) {
            sessionRef.current.then((s: any) => s.close?.()).catch(console.error);
            sessionRef.current = null;
        }
        setIsConnected(false);
        setIsConnecting(false);
    }, []);

    return { connect, disconnect, isConnected, isConnecting };
};
