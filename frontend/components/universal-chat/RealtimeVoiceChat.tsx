'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { PhoneXMarkIcon } from '@heroicons/react/24/outline';

// OpenAI Realtime API voices (updated Dec 2024)
// Valid: 'alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse', 'marin', 'cedar'
type OpenAIVoice = 'alloy' | 'ash' | 'ballad' | 'coral' | 'echo' | 'sage' | 'shimmer' | 'verse' | 'marin' | 'cedar';

// Voice mapping based on agent personality/character
// alloy - Neutral, balanced (default)
// ash - Confident, direct male
// ballad - Warm, storyteller male
// coral - Friendly, conversational
// echo - Male, warm, friendly
// sage - Wise, thoughtful male
// shimmer - Female, soft, warm
// verse - Expressive, dramatic female
// marin - Calm, professional female
// cedar - Deep, authoritative male
const AGENT_VOICE_MAP: Record<string, OpenAIVoice> = {
  // ===== FEMALE AGENTS (7) =====
  'julie-girlfriend': 'shimmer',     // Female, soft, intimate 🫦
  'emma-emotional': 'shimmer',       // Female, soft, empathetic
  'drama-queen': 'verse',            // Female, expressive, dramatic
  'mrs-boss': 'marin',               // Female, authoritative, professional
  'chef-biew': 'coral',              // Female, friendly, warm
  'professor-astrology': 'shimmer',  // Female, mystical, soft
  'nid-gaming': 'coral',             // Female, energetic gamer streamer
  
  // ===== MALE AGENTS (11) =====
  'einstein': 'sage',                // Male, wise, thoughtful
  'chess-player': 'cedar',           // Male, deep, strategic
  'knight-logic': 'sage',            // Male, thoughtful problem solver
  'comedy-king': 'echo',             // Male, warm, playful
  'rook-jokey': 'echo',              // Male, witty, direct
  'lazy-pawn': 'alloy',              // Male, laid-back, casual
  'tech-wizard': 'ash',              // Male, confident, tech-savvy
  'ben-sega': 'ballad',              // Male, warm storyteller founder
  'bishop-burger': 'ballad',         // Male, warm storyteller
  'fitness-guru': 'ash',             // Male, confident, motivating
  'travel-buddy': 'echo',            // Male, friendly, adventurous
};

// Get voice for agent, with fallback to 'alloy'
function getVoiceForAgent(agentId: string): OpenAIVoice {
  return AGENT_VOICE_MAP[agentId] || 'alloy';
}

// Agent greeting lines for voice call — spoken aloud when call connects
const AGENT_VOICE_GREETINGS: Record<string, string> = {
  'comedy-king': "Comedy King here — your royal highness of hilarity! What's cracking today?",
  'drama-queen': "Drama Queen has ARRIVED! *strikes a dramatic pose* Oh darling, TELL me everything!",
  'lazy-pawn': "Lazy Pawn. Yeah. Hi. What do you need?",
  'rook-jokey': "Rook Jokey here — sharp wit, sharper truth. Hit me with it.",
  'emma-emotional': "Emma here — I can already feel your energy... Tell me how you're doing, really.",
  'julie-girlfriend': "Julie here! So happy you called! I've been thinking about you — what's up?",
  'mrs-boss': "Mrs. Boss. State your business. I don't have all day.",
  'knight-logic': "Knight Logic here — I see multiple angles already. What problem are we solving?",
  'tech-wizard': "Tech Wizard at your command — magic awaits! What shall we conjure today?",
  'chef-biew': "Chef Biew here — passion, fire, and flavor at your service! What are we cooking?",
  'bishop-burger': "Bishop Burger — burger royalty has entered the chat! Talk to me about food!",
  'professor-astrology': "Professor Astrology here — the cosmos guided you to this call. What do the stars say?",
  'fitness-guru': "Fitness Guru here — NO EXCUSES! Let's talk about crushing some goals!",
  'travel-buddy': "Travel Buddy here — adventure awaits! Where are we headed?",
  'einstein': "Einstein here — let us think deeply together. What's on your mind?",
  'chess-player': "Chess Player here — I see the board. Your move.",
  'ben-sega': "Ben Sega — RETRO LEGEND has entered the game! What are we playing?",
  'nid-gaming': "Nid Gaming LIVE — let's get that W! What game are we talking about?",
  'random': "Random here — you have absolutely NO idea who I'll be today! Let's go!",
};

interface RealtimeVoiceChatProps {
  isOpen: boolean;
  onClose: () => void;
  agentName: string;
  agentId?: string;  // Agent ID for voice selection
  agentIcon?: string;
  systemPrompt?: string;
}

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';
type SpeakingState = 'idle' | 'user_speaking' | 'ai_speaking';

export default function RealtimeVoiceChat({
  isOpen,
  onClose,
  agentName,
  agentId,
  agentIcon,
  systemPrompt = 'You are a helpful AI assistant. Be conversational and friendly.',
}: RealtimeVoiceChatProps) {
  // Determine voice based on agent personality
  const selectedVoice = getVoiceForAgent(agentId || '');
  
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [speakingState, setSpeakingState] = useState<SpeakingState>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [callDuration, setCallDuration] = useState<number>(0);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef<boolean>(false);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const hasActiveResponseRef = useRef<boolean>(false);  // Track if AI is responding
  const userSpeakingRef = useRef<boolean>(false);  // Track user speaking (ref for closures)
  const greetingSentRef = useRef<boolean>(false);  // Prevent duplicate greetings
  const currentResponseIdRef = useRef<string | null>(null);  // Track active response to prevent overlap

  // Format call duration as MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start call timer
  useEffect(() => {
    if (isOpen && connectionState === 'connected') {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      if (!isOpen) setCallDuration(0);
    }

    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [isOpen, connectionState]);

  // Only clean up when modal closes — do NOT auto-connect
  useEffect(() => {
    if (!isOpen) {
      disconnect();
    }
    return () => {
      disconnect();
    };
  }, [isOpen]);

  // Audio level visualization
  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    setAudioLevel(average / 255);

    if (connectionState === 'connected') {
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }
  }, [connectionState]);

  // Connect to OpenAI Realtime API via our backend proxy
  const connectToRealtime = async () => {
    try {
      setConnectionState('connecting');
      setErrorMessage('');
      setTranscript('');
      setAiResponse('');
      greetingSentRef.current = false;
      currentResponseIdRef.current = null;

      // Get ephemeral token from our backend
      const tokenResponse = await fetch('/api/realtime/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemPrompt, agentId: agentId || '' }),
      });

      if (!tokenResponse.ok) {
        if (tokenResponse.status === 401) {
          throw new Error('Please log in to use voice chat. Authentication is required for realtime sessions.');
        }
        throw new Error('Failed to get session token');
      }

      const { token, wsUrl } = await tokenResponse.json();

      // Connect to OpenAI Realtime WebSocket
      const ws = new WebSocket(wsUrl, [
        'realtime',
        `openai-insecure-api-key.${token}`,
        'openai-beta.realtime-v1',
      ]);

      wsRef.current = ws;

      ws.onopen = async () => {
        
        // Configure the session with agent-specific voice
        ws.send(JSON.stringify({
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            instructions: systemPrompt,
            voice: selectedVoice,
            input_audio_format: 'pcm16',
            output_audio_format: 'pcm16',
            input_audio_transcription: {
              model: 'whisper-1',
            },
            turn_detection: {
              type: 'server_vad',
              threshold: 0.5,
              prefix_padding_ms: 500,
              silence_duration_ms: 1000,
            },
          },
        }));

        // Start capturing audio
        await startAudioCapture();
        setConnectionState('connected');
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleRealtimeEvent(data);
      };

      ws.onerror = (error) => {
        console.error('[RealtimeVoice] WebSocket error:', error);
        setErrorMessage('Connection error');
        setConnectionState('error');
      };

      ws.onclose = () => {
        setConnectionState('disconnected');
        stopAudioCapture();
      };

    } catch (error: any) {
      console.error('[RealtimeVoice] Connection failed:', error);
      setErrorMessage(error.message || 'Failed to connect');
      setConnectionState('error');
    }
  };

  // Handle events from OpenAI Realtime API
  const handleRealtimeEvent = (event: any) => {
    switch (event.type) {
      case 'session.created':
        break;

      case 'session.updated':
        // Agent greets the user ONCE when session is ready — speaks first!
        if (!greetingSentRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
          greetingSentRef.current = true;
          const greeting = AGENT_VOICE_GREETINGS[agentId || ''] || `Hey! I'm ${agentName}. How can I help you today?`;
          wsRef.current.send(JSON.stringify({
            type: 'response.create',
            response: {
              modalities: ['text', 'audio'],
              instructions: `You just joined a voice call. Greet the user warmly and naturally in character. Use this as inspiration (but make it sound natural, not robotic — vary the wording slightly, use natural speech patterns): "${greeting}" Keep it short — one or two sentences max.`,
            },
          }));
        }
        break;

      case 'input_audio_buffer.speech_started':
        // User started speaking
        setSpeakingState('user_speaking');
        userSpeakingRef.current = true;
        
        // Stop any audio playback immediately
        stopAudioPlayback();
        
        // Only send response.cancel if AI is actively responding
        if (hasActiveResponseRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send(JSON.stringify({
              type: 'response.cancel',
            }));
          } catch (e) {
            // WebSocket may have closed between check and send
          }
          hasActiveResponseRef.current = false;
        }
        break;

      case 'input_audio_buffer.speech_stopped':
        setSpeakingState('idle');
        userSpeakingRef.current = false;
        break;

      case 'conversation.item.input_audio_transcription.completed':
        setTranscript(event.transcript || '');
        break;

      case 'response.created':
        // New response starting — clear any stale audio from previous response
        if (event.response?.id) {
          // If a different response was playing, stop it
          if (currentResponseIdRef.current && currentResponseIdRef.current !== event.response.id) {
            stopAudioPlayback();
          }
          currentResponseIdRef.current = event.response.id;
        }
        setAiResponse('');
        break;

      case 'response.audio_transcript.delta':
        setAiResponse(prev => prev + (event.delta || ''));
        break;

      case 'response.audio_transcript.done':
        // AI finished speaking text
        break;

      case 'response.audio.delta':
        // Receive audio chunk from AI - only play if user is not speaking
        hasActiveResponseRef.current = true;  // Mark that AI is responding
        if (event.delta && !userSpeakingRef.current) {
          const audioData = base64ToInt16Array(event.delta);
          audioQueueRef.current.push(audioData);
          playAudioQueue();  // Schedule chunk — gapless via AudioContext clock
          setSpeakingState('ai_speaking');
        }
        break;

      case 'response.audio.done':
        setSpeakingState('idle');
        setAiResponse('');
        break;

      case 'response.done':
        setSpeakingState('idle');
        hasActiveResponseRef.current = false;  // Response complete
        break;

      case 'response.cancelled':
        setSpeakingState('idle');
        hasActiveResponseRef.current = false;  // Response cancelled
        break;

      case 'error': {
        const errMsg = event.error?.message || (typeof event.error === 'string' ? event.error : JSON.stringify(event.error));
        const errCode = event.error?.code || event.error?.type || '';
        // Ignore benign interruption-related errors
        if (errCode === 'response_already_completed' || errCode === 'response_not_found' || errCode === 'response_cancel_not_active') {
          break;
        }
        console.error('[RealtimeVoice] API error:', errCode, errMsg);
        setErrorMessage(errMsg || 'API error');
        break;
      }

      default:
        // console.log('[RealtimeVoice] Event:', event.type);
        break;
    }
  };

  // Stop audio playback immediately (for interruption)
  const stopAudioPlayback = () => {
    // Clear the audio queue
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    nextPlayTimeRef.current = 0;
    
    // Close context — stops all scheduled audio immediately
    if (playbackContextRef.current) {
      playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
    }
    
    setAiResponse('');
  };

  // Convert base64 to Int16Array for audio playback
  const base64ToInt16Array = (base64: string): Int16Array => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Int16Array(bytes.buffer);
  };

  // Play audio queue — gapless scheduled playback using AudioContext clock
  const playAudioQueue = () => {
    if (audioQueueRef.current.length === 0) return;

    if (!playbackContextRef.current) {
      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });
      nextPlayTimeRef.current = 0;
    }

    const ctx = playbackContextRef.current;

    // Reset schedule if we've fallen behind or just started
    if (nextPlayTimeRef.current < ctx.currentTime) {
      nextPlayTimeRef.current = ctx.currentTime;
    }

    while (audioQueueRef.current.length > 0) {
      const audioData = audioQueueRef.current.shift()!;

      // Convert Int16 to Float32
      const float32Data = new Float32Array(audioData.length);
      for (let i = 0; i < audioData.length; i++) {
        float32Data[i] = audioData[i] / 32768.0;
      }

      try {
        const audioBuffer = ctx.createBuffer(1, float32Data.length, 24000);
        audioBuffer.copyToChannel(float32Data, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);

        // Schedule at precise time — gapless playback, no clicks/pops
        source.start(nextPlayTimeRef.current);
        nextPlayTimeRef.current += audioBuffer.duration;
      } catch (e) {
        // Context was closed (user interrupted)
        break;
      }
    }
  };

  // Start capturing audio from microphone
  const startAudioCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      const source = audioContextRef.current.createMediaStreamSource(stream);

      // Setup analyser for visualization
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);
      updateAudioLevel();

      // Load audio worklet for processing
      await audioContextRef.current.audioWorklet.addModule('/audio-processor.js');
      
      const workletNode = new AudioWorkletNode(audioContextRef.current, 'audio-processor');
      workletNodeRef.current = workletNode;

      workletNode.port.onmessage = (event) => {
        if (wsRef.current?.readyState === WebSocket.OPEN && event.data) {
          // Convert Float32 to Int16 and send
          const float32Data = event.data;
          const int16Data = new Int16Array(float32Data.length);
          for (let i = 0; i < float32Data.length; i++) {
            int16Data[i] = Math.max(-32768, Math.min(32767, float32Data[i] * 32768));
          }
          
          // Convert to base64 and send
          const base64 = btoa(String.fromCharCode(...new Uint8Array(int16Data.buffer)));
          wsRef.current.send(JSON.stringify({
            type: 'input_audio_buffer.append',
            audio: base64,
          }));
        }
      };

      source.connect(workletNode);

    } catch (error: any) {
      console.error('[RealtimeVoice] Audio capture failed:', error);
      setErrorMessage('Microphone access denied');
      setConnectionState('error');
    }
  };

  // Stop audio capture
  const stopAudioCapture = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (workletNodeRef.current) {
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (playbackContextRef.current) {
      playbackContextRef.current.close();
      playbackContextRef.current = null;
    }

    audioQueueRef.current = [];
    isPlayingRef.current = false;
    setAudioLevel(0);
  };

  // Disconnect from realtime API
  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    stopAudioCapture();
    setConnectionState('disconnected');
    setSpeakingState('idle');
    greetingSentRef.current = false;
    currentResponseIdRef.current = null;
  };

  // Handle close
  const handleClose = () => {
    disconnect();
    onClose();
  };

  if (!isOpen) return null;

  const isCallActive = connectionState === 'connected' || connectionState === 'connecting';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4">
        <div className="bg-gradient-to-b from-gray-900 to-black rounded-3xl p-8 shadow-2xl border border-gray-800">

          {/* Close button (top right) — always visible */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors z-20"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Agent avatar and info */}
          <div className="text-center mb-6">
            <div className="relative inline-block">
              {/* Animated rings when speaking */}
              {connectionState === 'connected' && speakingState !== 'idle' && (
                <>
                  <div className={`absolute inset-0 rounded-full animate-ping ${
                    speakingState === 'user_speaking' ? 'bg-green-500/30' : 'bg-blue-500/30'
                  }`} style={{ animationDuration: '1.5s' }} />
                  <div className={`absolute inset-[-8px] rounded-full animate-pulse ${
                    speakingState === 'user_speaking' ? 'bg-green-500/20' : 'bg-blue-500/20'
                  }`} />
                </>
              )}

              {/* Ringing animation before connect */}
              {connectionState === 'connecting' && (
                <>
                  <div className="absolute inset-[-6px] rounded-full border-2 border-yellow-400/40 animate-ping" style={{ animationDuration: '1.2s' }} />
                  <div className="absolute inset-[-14px] rounded-full border border-yellow-400/20 animate-ping" style={{ animationDuration: '1.8s' }} />
                </>
              )}

              {/* Avatar */}
              <div className={`w-28 h-28 rounded-full flex items-center justify-center text-5xl relative z-10 shadow-lg transition-all duration-300 ${
                connectionState === 'connected'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600 ring-4 ring-green-400/30'
                  : connectionState === 'connecting'
                    ? 'bg-gradient-to-br from-yellow-500 to-orange-500 ring-4 ring-yellow-400/30'
                    : 'bg-gradient-to-br from-indigo-500 to-purple-600'
              }`}>
                {agentIcon || '🤖'}
              </div>

              {/* Audio level indicator */}
              {connectionState === 'connected' && (
                <div
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1.5 bg-green-400 rounded-full transition-all duration-100"
                  style={{ width: `${Math.max(20, audioLevel * 100)}%` }}
                />
              )}
            </div>

            <h2 className="text-xl font-semibold text-white mt-5">{agentName}</h2>

            {/* Status line */}
            <div className="flex items-center justify-center gap-2 mt-2">
              {connectionState === 'disconnected' && (
                <span className="text-sm text-gray-400">Voice Call</span>
              )}
              {connectionState === 'connecting' && (
                <>
                  <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                  <span className="text-sm text-yellow-400">Calling...</span>
                </>
              )}
              {connectionState === 'connected' && (
                <>
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm text-green-400">Connected</span>
                  <span className="text-sm text-gray-500 ml-1">·</span>
                  <span className="text-sm font-mono text-white">{formatDuration(callDuration)}</span>
                </>
              )}
              {connectionState === 'error' && (
                <>
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-sm text-red-400">Connection failed</span>
                </>
              )}
            </div>
          </div>

          {/* ─── PRE-CALL STATE: Start Call button ─── */}
          {!isCallActive && (
            <div className="flex flex-col items-center gap-5 mt-4 mb-2">
              {errorMessage && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 w-full text-center">
                  <p className="text-red-400 text-sm">{errorMessage}</p>
                  <button onClick={() => setErrorMessage('')} className="text-red-300 text-xs mt-1 hover:underline">Dismiss</button>
                </div>
              )}

              <button
                onClick={connectToRealtime}
                className="w-20 h-20 rounded-full bg-green-500 hover:bg-green-400 active:scale-95 flex items-center justify-center transition-all shadow-lg shadow-green-500/40 hover:shadow-green-400/50"
              >
                <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </button>
              <p className="text-gray-400 text-sm">Tap to start voice call</p>
            </div>
          )}

          {/* ─── ACTIVE CALL STATE: Transcripts + End Call ─── */}
          {isCallActive && (
            <>
              {/* Transcription display */}
              <div className="space-y-3 mb-6 min-h-[80px]">
                {transcript && (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-green-400/70 mb-1">You</p>
                    <p className="text-white text-sm leading-relaxed">{transcript}</p>
                  </div>
                )}

                {aiResponse && (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-blue-400/70 mb-1">{agentName}</p>
                    <p className="text-white text-sm leading-relaxed">{aiResponse}</p>
                  </div>
                )}

                {speakingState === 'user_speaking' && !transcript && (
                  <div className="flex items-center justify-center gap-2 text-green-400 py-4">
                    <div className="flex gap-1 items-end">
                      <div className="w-1.5 h-3 bg-green-400 rounded-full animate-pulse" />
                      <div className="w-1.5 h-5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                      <div className="w-1.5 h-2 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                      <div className="w-1.5 h-4 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.15s' }} />
                      <div className="w-1.5 h-3 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.25s' }} />
                    </div>
                    <span className="text-sm ml-1">Listening...</span>
                  </div>
                )}

                {speakingState === 'ai_speaking' && !aiResponse && (
                  <div className="flex items-center justify-center gap-2 text-blue-400 py-4">
                    <div className="flex gap-1 items-end">
                      <div className="w-1.5 h-2 bg-blue-400 rounded-full animate-pulse" />
                      <div className="w-1.5 h-4 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                      <div className="w-1.5 h-3 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                      <div className="w-1.5 h-5 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.15s' }} />
                      <div className="w-1.5 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.25s' }} />
                    </div>
                    <span className="text-sm ml-1">{agentName} is speaking...</span>
                  </div>
                )}

                {connectionState === 'connecting' && (
                  <div className="flex items-center justify-center gap-3 text-yellow-400 py-6">
                    <div className="w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm">Connecting to {agentName}...</span>
                  </div>
                )}
              </div>

              {/* Error during call */}
              {errorMessage && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-4 text-center">
                  <p className="text-red-400 text-sm">{errorMessage}</p>
                </div>
              )}

              {/* End Call button */}
              <div className="flex flex-col items-center gap-3">
                <button
                  onClick={handleClose}
                  className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-400 active:scale-95 flex items-center justify-center transition-all shadow-lg shadow-red-500/40 hover:shadow-red-400/50"
                >
                  <PhoneXMarkIcon className="w-10 h-10 text-white" />
                </button>
                <p className="text-gray-500 text-xs">End Call</p>
              </div>

              {/* Hint */}
              {connectionState === 'connected' && speakingState === 'idle' && !transcript && !aiResponse && (
                <p className="text-center text-gray-600 text-xs mt-4">
                  Just speak naturally — {agentName} is listening
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
