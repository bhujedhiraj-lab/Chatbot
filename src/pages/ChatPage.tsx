import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Code2,
  Compass,
  FileText,
  Lightbulb,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ChatInput } from '../components/ChatInput';
import { ImageLightbox, MessageBubble } from '../components/MessageBubble';
import { useChat } from '../context/ChatContext';
import { useSmartScroll } from '../hooks/useSmartScroll';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import type { ImageAttachment } from '../types/chat';

const STARTER_PROMPTS = [
  {
    icon: Code2,
    title: 'Debug or write code',
    prompt: 'Write a clean TypeScript utility to debounce async API calls with cancellation support.',
  },
  {
    icon: Lightbulb,
    title: 'Explain a concept clearly',
    prompt: 'Explain how transformer attention works in plain language with a concrete example.',
  },
  {
    icon: FileText,
    title: 'Draft & polish writing',
    prompt: 'Help me structure a concise technical project proposal with clear milestones.',
  },
  {
    icon: Compass,
    title: 'Plan & brainstorm',
    prompt: 'Give me a practical 4-week learning roadmap to master full-stack system design.',
  },
];

export const ChatPage: React.FC = () => {
  const {
    activeConversation,
    activeConversationId,
    settings,
    groqConfigured,
    modelsLoaded,
    isStreaming,
    streamingMessageId,
    errorBanner,
    dismissError,
    sendMessage,
    regenerateResponse,
    editAndResendMessage,
  } = useChat();

  const [lightboxImage, setLightboxImage] = useState<{ dataUrl: string; name: string } | null>(
    null
  );

  const messages = activeConversation?.messages ?? [];
  const lastMessage = messages[messages.length - 1];
  const streamingContentLength =
    isStreaming && lastMessage ? lastMessage.content.length : 0;

  const {
    containerRef,
    bottomAnchorRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
  } = useSmartScroll({
    messageCount: messages.length,
    streamingContentLength,
    activeConversationId,
  });

  const {
    isListening,
    interimTranscript,
    voiceError,
    clearVoiceError,
    startListening,
    stopListening,
    speakingMessageId,
    isSpeaking,
    isPaused,
    speakMessage,
    stopSpeaking,
  } = useVoiceAssistant(settings.voice);

  const handleSend = (text: string, images: ImageAttachment[]) => {
    if (isListening) {
      stopListening();
    }
    scrollToBottom('smooth');
    void sendMessage(text, images, (completedAssistantMsg) => {
      if (settings.voice.autoSpeakResponses && completedAssistantMsg.content) {
        speakMessage(completedAssistantMsg.id, completedAssistantMsg.content);
      }
    });
  };

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-white dark:bg-[#09090B]">
      {/* Global API Error or Setup Banner */}
      {(errorBanner || (modelsLoaded && !groqConfigured)) && (
        <div className="shrink-0 px-4 pt-3">
          <div className="max-w-3xl mx-auto">
            {errorBanner ? (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/35 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={dismissError}
                  className="p-1 rounded-md hover:bg-red-500/10 shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Backend <code className="font-mono">GROQ_API_KEY</code> is not set yet. Add it to your server{' '}
                  <code className="font-mono">.env</code> file (or AI Studio Secrets) to enable live Groq AI responses.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Chat Viewport */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="min-h-full max-w-3xl mx-auto flex flex-col items-center justify-center py-12 text-center">
            <BrandMark size={44} className="mb-5" />
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white text-balance max-w-xl">
              Hello! I&apos;m Nuvex AI. How can I help you today?
            </h1>
            <p className="mt-2.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
              Ask questions, write and review code, speak with voice input, or attach images using a vision model.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl text-left">
              {STARTER_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSend(item.prompt, [])}
                    className="group rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#121216] p-4 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-100/80 dark:hover:bg-[#17171C] transition-colors text-left"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      <Icon className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {item.prompt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto py-6 space-y-7">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreamingThis={isStreaming && streamingMessageId === msg.id}
                isStreamingAny={isStreaming}
                speakingMessageId={speakingMessageId}
                isSpeaking={isSpeaking}
                isPaused={isPaused}
                onRegenerate={(id) => void regenerateResponse(id)}
                onEditResend={(id, content) => void editAndResendMessage(id, content)}
                onSpeak={speakMessage}
                onStopSpeaking={stopSpeaking}
                onPreviewImage={(dataUrl, name) => setLightboxImage({ dataUrl, name })}
              />
            ))}
            <div ref={bottomAnchorRef} className="h-2" />
          </div>
        )}
      </div>

      {/* Floating Circular Down-Arrow Button (shown when user scrolls up) */}
      {showScrollButton && (
        <div className="relative w-full max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute -top-14 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 shadow-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center justify-center transition-transform hover:scale-105 z-20"
            aria-label="Scroll to latest message"
            title="Scroll to bottom"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <ChatInput
        isListening={isListening}
        interimTranscript={interimTranscript}
        voiceError={voiceError}
        onClearVoiceError={clearVoiceError}
        onToggleListening={startListening}
        onSend={handleSend}
      />

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </div>
  );
};
