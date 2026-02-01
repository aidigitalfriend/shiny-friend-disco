'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  MicrophoneIcon,
  StopIcon,
  SpeakerWaveIcon,
  XMarkIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/solid';
import { PhoneIcon, PhoneXMarkIcon } from '@heroicons/react/24/outline';

interface VoiceChatProps {
  isOpen: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => Promise<void>;
  agentName: string;
  agentIcon?: string;
  lastAssistantMessage?: string;
  isAIResponding?: boolean;
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export default function VoiceChat({
  isOpen,
  onClose,
  onSendMessage,
  agentName,
  agentIcon,
  lastAssistantMessage,
  isAIResponding,
}: VoiceChatProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [isAutoSpeak, setIsAutoSpeak] = useState<boolean>(true);
  const [callDuration, setCallDuration] = useState<number>(0);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Start call timer when voice chat opens
  useEffect(() => {
    if (isOpen) {
      setCallDuration(0);
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      setCallDuration(0);
    }

    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, [isOpen]);

  // Format call duration as MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Auto-speak AI responses
  useEffect(() => {
    if (isAutoSpeak && lastAssistantMessage && voiceState === 'idle' && !isAIResponding) {
      speakText(lastAssistantMessage);
    }
  }, [lastAssistantMessage, isAutoSpeak, isAIResponding]);

  // Cleanup on unmount or close
  useEffect(() => {
    return () => {
      stopRecording();
      stopSpeaking();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Audio level visualization
  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    // Calculate average level
    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    setAudioLevel(average / 255); // Normalize to 0-1

    if (voiceState === 'listening') {
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }
  }, [voiceState]);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      setErrorMessage('');
      setTranscript('');

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        }
      });
      streamRef.current = stream;

      // Setup audio analysis for visualization
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Create MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Process the recorded audio
        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          await processAudio(audioBlob);
        }
      };

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms
      setVoiceState('listening');

      // Start audio level updates
      updateAudioLevel();

      // Setup silence detection - auto-stop after 2 seconds of low audio
      setupSilenceDetection();

    } catch (error: any) {
      console.error('[VoiceChat] Failed to start recording:', error);
      setErrorMessage(error.message || 'Failed to access microphone');
      setVoiceState('error');
    }
  }, [updateAudioLevel]);

  // Setup silence detection
  const setupSilenceDetection = useCallback(() => {
    const checkSilence = () => {
      if (!analyserRef.current || voiceState !== 'listening') return;

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      
      // If audio is very low (silence threshold ~10), start silence timer
      if (average < 10) {
        if (!silenceTimeoutRef.current) {
          silenceTimeoutRef.current = setTimeout(() => {
            console.log('[VoiceChat] Silence detected, stopping recording');
            stopRecording();
          }, 2000); // Stop after 2 seconds of silence
        }
      } else {
        // Reset silence timer if there's audio
        if (silenceTimeoutRef.current) {
          clearTimeout(silenceTimeoutRef.current);
          silenceTimeoutRef.current = null;
        }
      }

      if (voiceState === 'listening') {
        setTimeout(checkSilence, 200);
      }
    };

    checkSilence();
  }, [voiceState]);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    setAudioLevel(0);
  }, []);

  // Process recorded audio - send to STT
  const processAudio = useCallback(async (audioBlob: Blob) => {
    setVoiceState('processing');

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('language', 'en');

      const response = await fetch('/api/stt', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Transcription failed');
      }

      const transcribedText = data.text?.trim();
      
      if (!transcribedText) {
        setVoiceState('idle');
        setTranscript('(No speech detected)');
        return;
      }

      setTranscript(transcribedText);
      
      // Send the transcribed text as a chat message
      await onSendMessage(transcribedText);
      setVoiceState('idle');

    } catch (error: any) {
      console.error('[VoiceChat] Processing error:', error);
      setErrorMessage(error.message || 'Failed to process audio');
      setVoiceState('error');
    }
  }, [onSendMessage]);

  // Speak text using TTS
  const speakText = useCallback(async (text: string) => {
    if (!text || voiceState === 'speaking') return;

    setVoiceState('speaking');

    try {
      // Clean the text for TTS
      const cleanText = text
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`(.*?)`/g, '$1')
        .replace(/^#+\s/gm, '')
        .replace(/^[•-]\s/gm, '')
        .replace(/>\s/g, '')
        .slice(0, 5000); // Limit length

      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText }),
      });

      if (!response.ok) {
        throw new Error('TTS generation failed');
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      ttsAudioRef.current = audio;

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        ttsAudioRef.current = null;
        setVoiceState('idle');
        
        // Auto-start listening again after AI finishes speaking
        if (isAutoSpeak) {
          setTimeout(() => {
            startRecording();
          }, 500);
        }
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        ttsAudioRef.current = null;
        setVoiceState('idle');
      };

      await audio.play();

    } catch (error: any) {
      console.error('[VoiceChat] TTS error:', error);
      setVoiceState('idle');
      // Fallback to browser TTS
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text.slice(0, 1000));
        utterance.onend = () => setVoiceState('idle');
        window.speechSynthesis.speak(utterance);
      }
    }
  }, [voiceState, isAutoSpeak, startRecording]);

  // Stop speaking
  const stopSpeaking = useCallback(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
  }, []);

  // Handle main button click
  const handleMainAction = useCallback(() => {
    switch (voiceState) {
      case 'idle':
      case 'error':
        startRecording();
        break;
      case 'listening':
        stopRecording();
        break;
      case 'speaking':
        stopSpeaking();
        break;
    }
  }, [voiceState, startRecording, stopRecording, stopSpeaking]);

  // End call
  const handleEndCall = useCallback(() => {
    stopRecording();
    stopSpeaking();
    onClose();
  }, [stopRecording, stopSpeaking, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4 bg-gradient-to-b from-gray-900 to-gray-950 rounded-3xl overflow-hidden shadow-2xl border border-gray-700/50">
        {/* Header */}
        <div className="relative px-6 pt-8 pb-4 text-center">
          <button
            onClick={handleEndCall}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
            title="Close voice chat"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>

          {/* Agent Avatar with pulse animation */}
          <div className="relative inline-block">
            <div 
              className={`absolute inset-0 rounded-full transition-all duration-300 ${
                voiceState === 'speaking' 
                  ? 'bg-green-500/30 animate-ping' 
                  : voiceState === 'listening'
                    ? 'bg-blue-500/30 animate-pulse'
                    : ''
              }`}
              style={{
                transform: voiceState === 'listening' ? `scale(${1 + audioLevel * 0.5})` : 'scale(1)',
              }}
            />
            <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-4xl shadow-lg">
              {agentIcon || '🤖'}
            </div>
          </div>

          <h2 className="mt-4 text-xl font-semibold text-white">{agentName}</h2>
          <p className="text-gray-400 text-sm">
            {voiceState === 'listening' && 'Listening...'}
            {voiceState === 'processing' && 'Processing...'}
            {voiceState === 'speaking' && 'Speaking...'}
            {voiceState === 'idle' && 'Tap to speak'}
            {voiceState === 'error' && errorMessage}
          </p>
          <p className="text-gray-500 text-xs mt-1">{formatDuration(callDuration)}</p>
        </div>

        {/* Audio Visualizer */}
        <div className="px-6 py-4">
          <div className="h-16 flex items-center justify-center gap-1">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className={`w-1 rounded-full transition-all duration-100 ${
                  voiceState === 'listening'
                    ? 'bg-blue-500'
                    : voiceState === 'speaking'
                      ? 'bg-green-500'
                      : 'bg-gray-700'
                }`}
                style={{
                  height: voiceState === 'listening' || voiceState === 'speaking'
                    ? `${Math.random() * 40 + 10 + audioLevel * 40}px`
                    : '8px',
                }}
              />
            ))}
          </div>
        </div>

        {/* Transcript display */}
        {transcript && (
          <div className="px-6 pb-4">
            <div className="bg-gray-800/50 rounded-xl p-4 max-h-32 overflow-y-auto">
              <p className="text-gray-300 text-sm">{transcript}</p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="px-6 pb-8">
          <div className="flex items-center justify-center gap-6">
            {/* Auto-speak toggle */}
            <button
              onClick={() => setIsAutoSpeak(!isAutoSpeak)}
              className={`p-4 rounded-full transition-all ${
                isAutoSpeak 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-gray-800 text-gray-500'
              }`}
              title={isAutoSpeak ? 'Auto-speak: ON' : 'Auto-speak: OFF'}
            >
              <SpeakerWaveIcon className="w-6 h-6" />
            </button>

            {/* Main action button */}
            <button
              onClick={handleMainAction}
              disabled={voiceState === 'processing'}
              className={`p-6 rounded-full transition-all transform hover:scale-105 active:scale-95 ${
                voiceState === 'listening'
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                  : voiceState === 'speaking'
                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/50'
                    : voiceState === 'processing'
                      ? 'bg-yellow-500 text-white animate-pulse'
                      : voiceState === 'error'
                        ? 'bg-red-500 text-white'
                        : 'bg-white text-gray-900'
              }`}
            >
              {voiceState === 'listening' ? (
                <StopIcon className="w-8 h-8" />
              ) : voiceState === 'processing' ? (
                <ArrowPathIcon className="w-8 h-8 animate-spin" />
              ) : voiceState === 'speaking' ? (
                <SpeakerWaveIcon className="w-8 h-8" />
              ) : (
                <MicrophoneIcon className="w-8 h-8" />
              )}
            </button>

            {/* End call button */}
            <button
              onClick={handleEndCall}
              className="p-4 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all"
              title="End call"
            >
              <PhoneXMarkIcon className="w-6 h-6" />
            </button>
          </div>

          <p className="text-center text-gray-500 text-xs mt-4">
            {voiceState === 'idle' && 'Press the microphone to start talking'}
            {voiceState === 'listening' && 'Release to send or wait for silence detection'}
            {voiceState === 'processing' && 'Converting speech to text...'}
            {voiceState === 'speaking' && 'Tap to interrupt'}
          </p>
        </div>
      </div>
    </div>
  );
}
