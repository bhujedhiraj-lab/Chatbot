import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Camera,
  ImagePlus,
  Mic,
  MicOff,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import type { ImageAttachment } from '../types/chat';
import { CameraModal } from './CameraModal';

interface ChatInputProps {
  isListening: boolean;
  interimTranscript: string;
  voiceError: string | null;
  onClearVoiceError: () => void;
  onToggleListening: (onTranscript: (text: string) => void) => void;
  onSend: (text: string, images: ImageAttachment[]) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ATTACHMENTS = 3;

export const ChatInput: React.FC<ChatInputProps> = ({
  isListening,
  interimTranscript,
  voiceError,
  onClearVoiceError,
  onToggleListening,
  onSend,
}) => {
  const { isStreaming, stopGenerating, models, selectedModelInfo, updateSettings } = useChat();

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);

  const visionModels = models.filter((m) => m.supportsVision);
  const hasImages = attachments.length > 0;
  const currentSupportsVision = Boolean(selectedModelInfo?.supportsVision);
  const visionBlocked = hasImages && !currentSupportsVision;

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputText]);

  // Close attachment menu on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttachmentError(null);

    const remainingSlots = MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setAttachmentError(`You can attach up to ${MAX_ATTACHMENTS} images per message.`);
      return;
    }

    const selected = Array.from(files).slice(0, remainingSlots);
    const validImages: ImageAttachment[] = [];

    for (const file of selected) {
      if (!ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) {
        setAttachmentError(
          `Unsupported file "${file.name}". Please upload JPG, JPEG, PNG, or WEBP images.`
        );
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setAttachmentError(`"${file.name}" exceeds the 5 MB image size limit.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      validImages.push({
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        dataUrl,
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
    }

    if (validImages.length > 0) {
      setAttachments((prev) => [...prev, ...validImages]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = () => {
    if (isStreaming || visionBlocked) return;
    if (!inputText.trim() && attachments.length === 0) return;
    onSend(inputText, attachments);
    setInputText('');
    setAttachments([]);
    setAttachmentError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleMicClick = () => {
    onToggleListening((finalChunk) => {
      setInputText((prev) => {
        const spacer = prev && !prev.endsWith(' ') ? ' ' : '';
        return `${prev}${spacer}${finalChunk}`;
      });
    });
  };

  const handleSwitchToVisionModel = () => {
    if (visionModels.length > 0) {
      updateSettings({ model: visionModels[0].id });
    }
  };

  return (
    <div className="shrink-0 w-full max-w-3xl mx-auto px-3 sm:px-4 pb-4 pt-2">
      {/* Voice or Attachment Error Notice */}
      {(voiceError || attachmentError) && (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{voiceError || attachmentError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClearVoiceError();
              setAttachmentError(null);
            }}
            className="p-1 hover:bg-red-500/10 rounded-md"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Honest Vision Capability Notice */}
      {visionBlocked && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          <span>
            The selected model ({selectedModelInfo?.name ?? 'text-only'}) only processes text and cannot analyze images.
          </span>
          {visionModels.length > 0 ? (
            <button
              type="button"
              onClick={handleSwitchToVisionModel}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white hover:bg-amber-500 font-medium transition-colors whitespace-nowrap"
            >
              Switch to {visionModels[0].name}
            </button>
          ) : (
            <span className="font-medium">No Groq vision model is currently available.</span>
          )}
        </div>
      )}

      {/* Active Voice Recording Bar */}
      {isListening && (
        <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-0.5 h-4" aria-hidden="true">
              <span className="w-0.5 h-3 bg-emerald-500 rounded-full voice-bar" />
              <span className="w-0.5 h-4 bg-emerald-500 rounded-full voice-bar [animation-delay:0.15s]" />
              <span className="w-0.5 h-2.5 bg-emerald-500 rounded-full voice-bar [animation-delay:0.3s]" />
              <span className="w-0.5 h-4 bg-emerald-500 rounded-full voice-bar [animation-delay:0.45s]" />
            </div>
            <span className="font-medium shrink-0">Listening…</span>
            {interimTranscript && (
              <span className="truncate opacity-80 italic">{interimTranscript}</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleMicClick}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-medium shrink-0"
          >
            Done
          </button>
        </div>
      )}

      {/* Main Composer Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] shadow-sm focus-within:border-zinc-400 dark:focus-within:border-zinc-600 transition-colors">
        {/* Image Attachment Preview Strip */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2.5 px-3.5 pt-3">
            {attachments.map((img) => (
              <div
                key={img.id}
                className="relative group rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              >
                <img
                  src={img.dataUrl}
                  alt={img.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((item) => item.id !== img.id))
                  }
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-zinc-900/85 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                  aria-label={`Remove ${img.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="px-3.5 pt-3 pb-2">
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Message Nuvex AI…"
            rows={1}
            aria-label="Message input"
            className="w-full max-h-[180px] resize-none bg-transparent text-[15px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Bottom Action Toolbar */}
        <div className="flex items-center justify-between px-2.5 pb-2.5">
          <div className="flex items-center gap-1">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => void handleFilesSelected(e.target.files)}
            />

            {/* Attachment Popover Button */}
            <div className="relative" ref={attachMenuRef}>
              <button
                type="button"
                onClick={() => setAttachMenuOpen((v) => !v)}
                className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
                aria-label="Attach image or take photo"
                title="Attach image"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {attachMenuOpen && (
                <div className="absolute bottom-12 left-0 w-48 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181D] shadow-xl p-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <ImagePlus className="w-4 h-4 text-emerald-500" />
                    <span>Upload Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      setCameraOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Camera className="w-4 h-4 text-emerald-500" />
                    <span>Take Photo</span>
                  </button>
                </div>
              )}
            </div>

            {/* Voice Microphone Button */}
            <button
              type="button"
              onClick={handleMicClick}
              className={`p-2 rounded-xl transition-colors ${
                isListening
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800'
              }`}
              aria-label={isListening ? 'Stop voice recording' : 'Start voice input'}
              title={isListening ? 'Stop listening' : 'Voice input'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-zinc-400 dark:text-zinc-500">
              Shift + Enter for new line
            </span>

            {isStreaming ? (
              <button
                type="button"
                onClick={stopGenerating}
                className="w-9 h-9 rounded-xl bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 flex items-center justify-center transition-colors"
                aria-label="Stop generating"
                title="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={visionBlocked || (!inputText.trim() && attachments.length === 0)}
                className="w-9 h-9 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                aria-label="Send message"
                title="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <CameraModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(photo) => {
          setAttachmentError(null);
          setAttachments((prev) => {
            if (prev.length >= MAX_ATTACHMENTS) {
              setAttachmentError(`You can attach up to ${MAX_ATTACHMENTS} images per message.`);
              return prev;
            }
            return [...prev, photo];
          });
        }}
      />
    </div>
  );
};
