import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ChatMessage } from '../types/chat';
import { BrandMark } from './BrandMark';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreamingThis: boolean;
  isStreamingAny: boolean;
  speakingMessageId: string | null;
  isSpeaking: boolean;
  isPaused: boolean;
  onRegenerate: (id: string) => void;
  onEditResend: (id: string, newContent: string) => void;
  onSpeak: (id: string, text: string) => void;
  onStopSpeaking: () => void;
  onPreviewImage: (dataUrl: string, name: string) => void;
}

function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isStreamingThis,
  isStreamingAny,
  speakingMessageId,
  isSpeaking,
  isPaused,
  onRegenerate,
  onEditResend,
  onSpeak,
  onStopSpeaking,
  onPreviewImage,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);

  const isUser = message.role === 'user';
  const isSpeakingThis = speakingMessageId === message.id && isSpeaking;

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleStartEdit = () => {
    setEditDraft(message.content);
    setIsEditing(true);
  };

  const handleConfirmEdit = () => {
    if (!editDraft.trim() && (!message.images || message.images.length === 0)) return;
    setIsEditing(false);
    onEditResend(message.id, editDraft);
  };

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="group flex flex-col items-end gap-1.5"
      >
        {isEditing ? (
          <div className="w-full max-w-xl rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 shadow-sm">
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={3}
              aria-label="Edit prompt message"
              className="w-full resize-none bg-transparent text-[15px] text-zinc-900 dark:text-zinc-100 focus:outline-none leading-relaxed"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleConfirmEdit();
                } else if (e.key === 'Escape') {
                  setIsEditing(false);
                }
              }}
              autoFocus
            />
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmEdit}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
              >
                Save & Resend
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[85%] sm:max-w-[75%] flex flex-col items-end gap-2">
            {message.images && message.images.length > 0 && (
              <div className="flex flex-wrap justify-end gap-2">
                {message.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => onPreviewImage(img.dataUrl, img.name)}
                    className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    aria-label={`View attached image ${img.name}`}
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      referrerPolicy="no-referrer"
                      className="max-h-52 max-w-[240px] object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {message.content && (
              <div className="rounded-2xl rounded-br-sm bg-zinc-100 dark:bg-[#1E1E24] text-zinc-900 dark:text-zinc-100 px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap border border-zinc-200/70 dark:border-zinc-800/80">
                {message.content}
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-zinc-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <span className="tabular-nums">{formatMessageTime(message.createdAt)}</span>
              {!isStreamingAny && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                  aria-label="Edit and resend message"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
              {message.content && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                  aria-label="Copy message"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="group flex items-start gap-3.5"
    >
      <div className="shrink-0 mt-0.5">
        <BrandMark size={28} />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-display font-semibold text-zinc-900 dark:text-zinc-100">
            Nuvex AI
          </span>
          {message.model && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[220px]">{message.model}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatMessageTime(message.createdAt)}</span>
        </div>

        {message.isError ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{message.content}</p>
          </div>
        ) : !message.content && isStreamingThis ? (
          <div className="flex items-center gap-1.5 py-2" aria-label="Nuvex AI is thinking">
            <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:-0.3s]" />
            <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:-0.15s]" />
            <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce" />
          </div>
        ) : (
          <div className="relative">
            <MarkdownRenderer content={message.content} />
            {isStreamingThis && (
              <span
                className="inline-block w-2 h-4 ml-1 align-middle bg-emerald-500 animate-pulse rounded-xs"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {!isStreamingThis && message.content && (
          <div className="flex flex-wrap items-center gap-1 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              aria-label="Copy AI response"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {!message.isError && (
              <>
                <button
                  type="button"
                  onClick={() => onSpeak(message.id, message.content)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                    isSpeakingThis
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                  aria-label={
                    isSpeakingThis ? (isPaused ? 'Resume speech' : 'Pause speech') : 'Read aloud'
                  }
                >
                  {isSpeakingThis ? (
                    isPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    )
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                {isSpeakingThis && (
                  <button
                    type="button"
                    onClick={onStopSpeaking}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                    aria-label="Stop voice playback"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                )}
              </>
            )}

            {!isStreamingAny && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                aria-label="Regenerate response"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

interface ImageLightboxProps {
  image: { dataUrl: string; name: string } | null;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ image, onClose }) => {
  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <div
        className="relative max-w-4xl max-h-[90vh] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-11 right-0 rounded-full bg-zinc-900/90 p-2 text-white hover:bg-zinc-800 transition-colors"
          aria-label="Close image preview"
        >
          <X className="w-5 h-5" />
        </button>
        <img
          src={image.dataUrl}
          alt={image.name}
          referrerPolicy="no-referrer"
          className="max-h-[85vh] max-w-full rounded-xl object-contain border border-white/10"
        />
        <span className="mt-2 text-xs text-zinc-300">{image.name}</span>
      </div>
    </div>
  );
};
