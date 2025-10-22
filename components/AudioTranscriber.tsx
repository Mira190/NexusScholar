import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob as GenaiBlob } from '@google/genai';
import { Feature } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';
import { MicIcon, StopCircleIcon } from './Icons';
import { encode } from '../utils/helpers';

interface AudioTranscriberProps {
    addToHistory: (item: any) => void;
}

const AudioTranscriber: React.FC<AudioTranscriberProps> = ({ addToHistory }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [polishedTranscript, setPolishedTranscript] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }
        setIsRecording(false);
    }, []);

    const startRecording = useCallback(async () => {
        if (isRecording) return;
        setTranscript('');
        setPolishedTranscript('');
        setError('');
        setIsRecording(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    inputAudioTranscription: {},
                    responseModalities: []
                },
                callbacks: {
                    onopen: () => {
                        const source = audioContextRef.current!.createMediaStreamSource(stream);
                        mediaStreamSourceRef.current = source;
                        const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob: GenaiBlob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(audioContextRef.current!.destination);
                    },
                    onmessage: (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            setTranscript(prev => prev + text);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live API Error:', e);
                        setError('A connection error occurred.');
                        stopRecording();
                    },
                    onclose: () => {
                        // Clean up
                    },
                }
            });

            mediaRecorderRef.current.start();

        } catch (err) {
            console.error('Error starting recording:', err);
            setError('Could not start recording. Please ensure microphone access is granted.');
            setIsRecording(false);
        }
    }, [isRecording, stopRecording]);
    
    useEffect(() => {
        return () => {
            stopRecording();
        };
    }, [stopRecording]);

    const handlePolish = useCallback(async () => {
        if (!transcript) {
            setError('No transcript to polish.');
            return;
        }
        setIsLoading(true);
        setError('');
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const prompt = `The following is a transcript of a spoken research idea. 
            Please format it, correct any grammatical errors, and enhance the language to be more professional and academic. 
            If the text contains multiple languages, provide a polished professional English translation.

            Transcript: "${transcript}"`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-pro',
                // FIX: Simplified the 'contents' parameter for a single text prompt.
                contents: prompt,
            });
            const polishedText = response.text;
            setPolishedTranscript(polishedText);
            addToHistory({
                feature: Feature.AUDIO,
                input: transcript,
                output: polishedText,
            });
        } catch (e: any) {
            console.error(e);
            setError('Failed to polish transcript.');
        } finally {
            setIsLoading(false);
        }
    }, [transcript, addToHistory]);

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-semibold mb-2">Audio Transcription & Polishing</h2>
            <p className="text-slate-600 mb-6">Record your thoughts, research notes, or meeting discussions. Get a live transcript and then polish it with AI.</p>
            
            <div className="flex items-center gap-4 mb-4">
                <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`flex items-center justify-center w-20 h-20 rounded-full transition-all text-white ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                    {isRecording ? <StopCircleIcon /> : <MicIcon />}
                </button>
                <div className="text-slate-600">
                    <p className="font-medium">{isRecording ? "Recording in progress..." : "Ready to record"}</p>
                    <p className="text-sm">{isRecording ? "Click the button to stop." : "Click the button to start."}</p>
                </div>
            </div>

            <div className="bg-white p-4 border border-slate-200 rounded-lg min-h-[120px] mb-4">
                <h4 className="font-semibold text-slate-500 text-sm mb-2">Live Transcript</h4>
                <p className="text-slate-700">{transcript || '...'}</p>
            </div>
            
            <ActionButton onClick={handlePolish} isLoading={isLoading} disabled={!transcript || isRecording}>
                Polish Transcript
            </ActionButton>

            {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

            {polishedTranscript && (
                 <ResultCard title="Polished & Translated Text">
                    <div className="whitespace-pre-wrap font-serif text-base">{polishedTranscript}</div>
                </ResultCard>
            )}
        </div>
    );
};

export default AudioTranscriber;