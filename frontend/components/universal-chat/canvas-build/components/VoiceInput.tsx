'use client';
/**
 * VoiceInput — Voice-to-text input for canvas-build
 * Uses Web Speech API for voice-driven code generation
 */
import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Loader2, Volume2, X } from 'lucide-react';

// Web Speech API type declarations (not in standard TS libs)
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: { [index: number]: { [index: number]: { transcript: string }; isFinal: boolean }; length: number };
}
interface SpeechRecognitionErrorEvent {
  error: string;
}
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  onClose: () => void;
  isProcessing?: boolean;
  placeholder?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Web Speech API lacks standard TS types
const SpeechRecognition = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition : null;

const VoiceInput: React.FC<VoiceInputProps> = ({ onTranscript, onClose, isProcessing = false, placeholder = 'Click to speak...' }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!SpeechRecognition) { setError('Voice input not supported in this browser'); return; }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onstart = () => { setIsListening(true); setError(null); };
    recognition.onend = () => { setIsListening(false); stopVolumeAnalysis(); };
    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false); stopVolumeAnalysis();
      if (event.error === 'not-allowed') setError('Microphone access denied');
      else if (event.error === 'no-speech') setError('No speech detected');
      else setError(`Error: ${event.error}`);
    };
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += part;
        else interimTranscript += part;
      }
      setTranscript(finalTranscript || interimTranscript);
      if (finalTranscript) onTranscript(finalTranscript);
    };
    recognitionRef.current = recognition;
    return () => { recognitionRef.current?.stop(); stopVolumeAnalysis(); };
  }, [onTranscript]);

  const startVolumeAnalysis = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      audioContextRef.current = ctx;
      analyserRef.current = analyser;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setVolume(avg / 255);
        animationRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {}
  };

  const stopVolumeAnalysis = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    audioContextRef.current?.close();
    audioContextRef.current = null;
    analyserRef.current = null;
    setVolume(0);
  };

  const toggleListening = () => {
    if (isListening) { recognitionRef.current?.stop(); stopVolumeAnalysis(); }
    else { setTranscript(''); setError(null); recognitionRef.current?.start(); startVolumeAnalysis(); }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#0a0a0a] rounded-3xl shadow-2xl p-8 w-full max-w-sm relative border border-cyan-900/30">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-cyan-500/10 rounded-xl transition-colors">
          <X className="w-5 h-5 text-gray-500" />
        </button>
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-cyan-900/50 to-emerald-900/50 rounded-xl">
              <Volume2 className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-200">Voice Input</h2>
              <p className="text-sm text-gray-500">Speak to generate code</p>
            </div>
          </div>

          <button onClick={toggleListening} disabled={isProcessing || !SpeechRecognition} className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-red-500/20 border-2 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.3)]' : 'bg-cyan-500/10 border-2 border-cyan-500/30 hover:bg-cyan-500/20'}`}
            style={isListening ? { transform: `scale(${1 + volume * 0.15})` } : undefined}>
            {isProcessing ? <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" /> : isListening ? <MicOff className="w-8 h-8 text-red-400" /> : <Mic className="w-8 h-8 text-cyan-400" />}
          </button>

          {isListening && (
            <div className="flex items-center gap-1 h-8">
              {[...Array(20)].map((_, i) => (
                <div key={i} className="w-1 bg-cyan-400/60 rounded-full transition-all duration-75" style={{ height: `${Math.max(4, volume * 32 * (0.5 + Math.random() * 0.5))}px` }} />
              ))}
            </div>
          )}

          {transcript && (
            <div className="w-full p-3 bg-white/[0.04] border border-white/[0.06] rounded-xl">
              <p className="text-sm text-gray-300">{transcript}</p>
            </div>
          )}

          {error && (
            <div className="w-full p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <p className="text-xs text-gray-500 text-center">{isListening ? 'Listening... Click to stop' : placeholder}</p>
        </div>
      </div>
    </div>
  );
};

export default VoiceInput;
