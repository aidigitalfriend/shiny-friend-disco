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
  // ===== FEMALE AGENTS (6) =====
  'julie-girlfriend': 'shimmer',     // Female, soft, intimate 🫦
  'emma-emotional': 'shimmer',       // Female, soft, empathetic
  'drama-queen': 'verse',            // Female, expressive, dramatic
  'mrs-boss': 'marin',               // Female, authoritative, professional
  'chef-biew': 'coral',              // Female, friendly, warm
  'professor-astrology': 'shimmer',  // Female, mystical, soft
  
  // ===== MALE AGENTS (12) =====
  'einstein': 'sage',                // Male, wise, thoughtful
  'chess-player': 'cedar',           // Male, deep, strategic
  'knight-logic': 'sage',            // Male, thoughtful problem solver
  'comedy-king': 'echo',             // Male, warm, playful
  'rook-jokey': 'echo',              // Male, witty, direct
  'lazy-pawn': 'alloy',              // Male, laid-back, casual
  'tech-wizard': 'alloy',            // Male, tech-savvy, balanced
  'ben-sega': 'coral',               // Male, friendly founder
  'bishop-burger': 'ballad',         // Male, warm storyteller
  'fitness-guru': 'ash',             // Male, confident, motivating
  'travel-buddy': 'echo',            // Male, friendly, adventurous
  'nid-gaming': 'echo',              // Male, energetic gamer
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
  const hasActiveResponseRef = useRef<boolean>(false);  // Track if AI is responding
  const userSpeakingRef = useRef<boolean>(false);  // Track user speaking (ref for closures)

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

  // Connect to OpenAI Realtime API when modal opens
  useEffect(() => {
    if (isOpen) {
      connectToRealtime();
    } else {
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

      // Get ephemeral token from our backend
      const tokenResponse = await fetch('/api/realtime/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemPrompt }),
      });

      if (!tokenResponse.ok) {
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
        console.log('[RealtimeVoice] WebSocket connected, using voice:', selectedVoice);
        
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
              prefix_padding_ms: 300,
              silence_duration_ms: 500,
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
        console.log('[RealtimeVoice] WebSocket closed');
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
        console.log('[RealtimeVoice] Session created');
        break;

      case 'session.updated':
        console.log('[RealtimeVoice] Session updated');
        // Agent greets the user when session is ready — speaks first!
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          const greeting = AGENT_VOICE_GREETINGS[agentId || ''] || `Hey! I'm ${agentName}. How can I help you today?`;
          console.log('[RealtimeVoice] Agent greeting:', greeting);
          wsRef.current.send(JSON.stringify({
            type: 'response.create',
            response: {
              modalities: ['text', 'audio'],
              instructions: `Greet the user with EXACTLY this line (spoken naturally, with personality and emotion): "${greeting}"  Do NOT add anything else. Just the greeting.`,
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
          console.log('[RealtimeVoice] User interrupted AI - cancelling response');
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
          if (!isPlayingRef.current) {
            playAudioQueue();
          }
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
        console.log('[RealtimeVoice] Response cancelled (user interrupted)');
        setSpeakingState('idle');
        hasActiveResponseRef.current = false;  // Response cancelled
        break;

      case 'error': {
        const errMsg = event.error?.message || (typeof event.error === 'string' ? event.error : JSON.stringify(event.error));
        const errCode = event.error?.code || event.error?.type || '';
        // Ignore benign interruption-related errors
        if (errCode === 'response_already_completed' || errCode === 'response_not_found') {
          console.log('[RealtimeVoice] Benign error (ignored):', errCode);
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
    
    // Stop and close the playback context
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

  // Play audio queue
  const playAudioQueue = async () => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;

    isPlayingRef.current = true;

    if (!playbackContextRef.current) {
      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });
    }

    while (audioQueueRef.current.length > 0 && isPlayingRef.current) {
      // Check if we should stop (user interrupted)
      if (!isPlayingRef.current) {
        break;
      }
      
      const audioData = audioQueueRef.current.shift()!;
      
      // Convert Int16 to Float32
      const float32Data = new Float32Array(audioData.length);
      for (let i = 0; i < audioData.length; i++) {
        float32Data[i] = audioData[i] / 32768.0;
      }

      // Check again before creating buffer
      if (!isPlayingRef.current || !playbackContextRef.current) {
        break;
      }

      try {
        const audioBuffer = playbackContextRef.current.createBuffer(1, float32Data.length, 24000);
        audioBuffer.copyToChannel(float32Data, 0);

        const source = playbackContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(playbackContextRef.current.destination);
        
        await new Promise<void>((resolve) => {
          source.onended = () => resolve();
          source.start();
        });
      } catch (e) {
        // Context was closed (interrupted)
        break;
      }
    }

    isPlayingRef.current = false;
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
  };

  // Handle close
  const handleClose = () => {
    disconnect();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4">
        {/* Phone-like interface */}
        <div className="bg-gradient-to-b from-gray-900 to-black rounded-3xl p-8 shadow-2xl border border-gray-800">
          
          {/* Agent avatar and status */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              {/* Animated rings when speaking */}
              {speakingState !== 'idle' && (
                <>
                  <div className={`absolute inset-0 rounded-full animate-ping ${
                    speakingState === 'user_speaking' ? 'bg-green-500/30' : 'bg-blue-500/30'
                  }`} style={{ animationDuration: '1.5s' }} />
                  <div className={`absolute inset-[-8px] rounded-full animate-pulse ${
                    speakingState === 'user_speaking' ? 'bg-green-500/20' : 'bg-blue-500/20'
                  }`} />
                </>
              )}
              
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-4xl relative z-10 shadow-lg">
                {agentIcon || '🤖'}
              </div>
              
              {/* Audio level indicator */}
              {connectionState === 'connected' && (
                <div 
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 bg-green-500 rounded-full transition-all duration-100"
                  style={{ width: `${Math.max(20, audioLevel * 100)}%` }}
                />
              )}
            </div>
            
            <h2 className="text-xl font-semibold text-white mt-4">{agentName}</h2>
            
            {/* Connection status */}
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${
                connectionState === 'connected' ? 'bg-green-500 animate-pulse' :
                connectionState === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                connectionState === 'error' ? 'bg-red-500' : 'bg-gray-500'
              }`} />
              <span className="text-sm text-gray-400">
                {connectionState === 'connected' ? 'Connected - Just talk!' :
                 connectionState === 'connecting' ? 'Connecting...' :
                 connectionState === 'error' ? 'Connection failed' : 'Disconnected'}
              </span>
            </div>

            {/* Call duration */}
            {connectionState === 'connected' && (
              <p className="text-2xl font-mono text-white mt-4">
                {formatDuration(callDuration)}
              </p>
            )}
          </div>

          {/* Transcription display */}
          <div className="space-y-3 mb-8 min-h-[100px]">
            {transcript && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                <p className="text-xs text-green-400 mb-1">You said:</p>
                <p className="text-white text-sm">{transcript}</p>
              </div>
            )}
            
            {aiResponse && (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                <p className="text-xs text-blue-400 mb-1">{agentName}:</p>
                <p className="text-white text-sm">{aiResponse}</p>
              </div>
            )}

            {speakingState === 'user_speaking' && !transcript && (
              <div className="flex items-center justify-center gap-2 text-green-400">
                <div className="flex gap-1">
                  <div className="w-2 h-4 bg-green-400 rounded animate-pulse" />
                  <div className="w-2 h-6 bg-green-400 rounded animate-pulse" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-3 bg-green-400 rounded animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-5 bg-green-400 rounded animate-pulse" style={{ animationDelay: '0.3s' }} />
                </div>
                <span className="text-sm">Listening...</span>
              </div>
            )}

            {speakingState === 'ai_speaking' && !aiResponse && (
              <div className="flex items-center justify-center gap-2 text-blue-400">
                <div className="flex gap-1">
                  <div className="w-2 h-3 bg-blue-400 rounded animate-pulse" />
                  <div className="w-2 h-5 bg-blue-400 rounded animate-pulse" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-4 bg-blue-400 rounded animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-6 bg-blue-400 rounded animate-pulse" style={{ animationDelay: '0.3s' }} />
                </div>
                <span className="text-sm">Speaking...</span>
              </div>
            )}
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-4 text-center">
              <p className="text-red-400 text-sm">{errorMessage}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex justify-center gap-4">
            {connectionState === 'disconnected' || connectionState === 'error' ? (
              <button
                onClick={connectToRealtime}
                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center transition-all shadow-lg shadow-green-500/30"
              >
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </button>
            ) : connectionState === 'connecting' ? (
              <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <button
                onClick={handleClose}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all shadow-lg shadow-red-500/30"
              >
                <PhoneXMarkIcon className="w-8 h-8 text-white" />
              </button>
            )}
          </div>

          {/* Instructions */}
          {connectionState === 'connected' && (
            <p className="text-center text-gray-500 text-xs mt-6">
              Just speak naturally. I'm listening and will respond automatically.
            </p>
          )}

          {/* Close button (top right) */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
