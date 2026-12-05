import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceSettings } from '../types/chat';

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function stripMarkdownForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]+/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function useVoiceAssistant(voiceSettings: VoiceSettings) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRecognitionSupported = Boolean(getSpeechRecognitionCtor());
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!speechSynthesisSupported) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [speechSynthesisSupported]);

  // Clean up speech & recognition on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSynthesisSupported]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(
    (onFinalTranscript: (transcript: string) => void) => {
      setVoiceError(null);
      const RecognitionCtor = getSpeechRecognitionCtor();
      if (!RecognitionCtor) {
        setVoiceError(
          'Speech recognition is not supported in this browser. Try Chrome, Edge, or Safari.'
        );
        return;
      }

      if (isListening) {
        stopListening();
        return;
      }

      try {
        const recognition = new RecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = voiceSettings.recognitionLang || 'en-US';

        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          let interim = '';
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const text = result[0]?.transcript ?? '';
            if (result.isFinal) {
              finalChunk += text;
            } else {
              interim += text;
            }
          }
          setInterimTranscript(interim);
          if (finalChunk.trim()) {
            onFinalTranscript(finalChunk.trim());
          }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setVoiceError(
              'Microphone access was denied. Please enable microphone permissions in your browser settings.'
            );
          } else if (event.error === 'audio-capture') {
            setVoiceError('No microphone device was detected on your system.');
          } else if (event.error === 'network') {
            setVoiceError('Speech recognition requires an active internet connection.');
          } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
            setVoiceError(`Voice recognition error: ${event.error}`);
          }
          setIsListening(false);
          setInterimTranscript('');
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript('');
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsListening(true);
      } catch {
        setVoiceError('Unable to start microphone voice input. Check browser permissions.');
        setIsListening(false);
      }
    },
    [isListening, stopListening, voiceSettings.recognitionLang]
  );

  const stopSpeaking = useCallback(() => {
    if (!speechSynthesisSupported) return;
    window.speechSynthesis.cancel();
    setSpeakingMessageId(null);
    setIsSpeaking(false);
    setIsPaused(false);
  }, [speechSynthesisSupported]);

  const speakMessage = useCallback(
    (messageId: string, rawText: string) => {
      if (!speechSynthesisSupported) {
        setVoiceError('Text-to-speech playback is not supported in this browser.');
        return;
      }

      if (speakingMessageId === messageId && isSpeaking) {
        if (isPaused) {
          window.speechSynthesis.resume();
          setIsPaused(false);
        } else {
          window.speechSynthesis.pause();
          setIsPaused(true);
        }
        return;
      }

      window.speechSynthesis.cancel();
      const cleanText = stripMarkdownForSpeech(rawText);
      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = voiceSettings.speechRate;
      utterance.pitch = voiceSettings.speechPitch;

      if (voiceSettings.voiceURI) {
        const chosen = availableVoices.find((v) => v.voiceURI === voiceSettings.voiceURI);
        if (chosen) {
          utterance.voice = chosen;
        }
      }

      utterance.onstart = () => {
        setSpeakingMessageId(messageId);
        setIsSpeaking(true);
        setIsPaused(false);
      };
      utterance.onend = () => {
        setSpeakingMessageId(null);
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setSpeakingMessageId(null);
        setIsSpeaking(false);
        setIsPaused(false);
      };

      setSpeakingMessageId(messageId);
      setIsSpeaking(true);
      setIsPaused(false);
      window.speechSynthesis.speak(utterance);
    },
    [
      availableVoices,
      isPaused,
      isSpeaking,
      speakingMessageId,
      speechSynthesisSupported,
      voiceSettings.speechPitch,
      voiceSettings.speechRate,
      voiceSettings.voiceURI,
    ]
  );

  const pauseOrResumeSpeaking = useCallback(() => {
    if (!speechSynthesisSupported || !isSpeaking) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isPaused, isSpeaking, speechSynthesisSupported]);

  return {
    speechRecognitionSupported,
    speechSynthesisSupported,
    isListening,
    interimTranscript,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    startListening,
    stopListening,
    speakingMessageId,
    isSpeaking,
    isPaused,
    availableVoices,
    speakMessage,
    pauseOrResumeSpeaking,
    stopSpeaking,
  };
}
