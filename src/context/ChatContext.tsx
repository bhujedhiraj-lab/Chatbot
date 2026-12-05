import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAvailableModels, streamChatCompletion } from '../services/apiService';
import {
  DEFAULT_SETTINGS,
  loadActiveConversationId,
  loadConversations,
  loadSettings,
  saveActiveConversationId,
  saveConversations,
  saveSettings,
} from '../services/storageService';
import type {
  AppSettings,
  ChatMessage,
  Conversation,
  GroqModelInfo,
  ImageAttachment,
} from '../types/chat';

export type ActivePage = 'chat' | 'settings';

interface ChatContextValue {
  conversations: Conversation[];
  activeConversationId: string | null;
  activeConversation: Conversation | null;
  settings: AppSettings;
  models: GroqModelInfo[];
  selectedModelInfo: GroqModelInfo | undefined;
  groqConfigured: boolean;
  modelsLoaded: boolean;
  isStreaming: boolean;
  streamingMessageId: string | null;
  errorBanner: string | null;
  sidebarOpen: boolean;
  activePage: ActivePage;
  setSidebarOpen: (open: boolean) => void;
  setActivePage: (page: ActivePage) => void;
  createNewChat: () => void;
  selectConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  clearConversation: (id: string) => void;
  clearAllConversations: () => void;
  sendMessage: (
    text: string,
    images?: ImageAttachment[],
    onResponseComplete?: (assistantMsg: ChatMessage) => void
  ) => Promise<void>;
  stopGenerating: () => void;
  regenerateResponse: (assistantMessageId: string) => Promise<void>;
  editAndResendMessage: (userMessageId: string, newContent: string) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => void;
  refreshModels: () => Promise<void>;
  dismissError: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function generateTitleFromPrompt(text: string, hasImages: boolean): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return hasImages ? 'Image Analysis' : 'New Conversation';
  }
  return cleaned.length > 44 ? `${cleaned.slice(0, 44).trim()}…` : cleaned;
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const saved = loadActiveConversationId();
    const loaded = loadConversations();
    if (saved && loaded.some((c) => c.id === saved)) {
      return saved;
    }
    return loaded[0]?.id ?? null;
  });
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [models, setModels] = useState<GroqModelInfo[]>([]);
  const [groqConfigured, setGroqConfigured] = useState<boolean>(true);
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(false);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });
  const [activePage, setActivePage] = useState<ActivePage>('chat');

  const abortControllerRef = useRef<AbortController | null>(null);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist conversations
  useEffect(() => {
    const ok = saveConversations(conversations);
    if (!ok) {
      setErrorBanner(
        'Browser storage quota reached. Consider exporting or deleting older conversations with large images.'
      );
    }
  }, [conversations]);

  // Persist active conversation id
  useEffect(() => {
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  const refreshModels = useCallback(async () => {
    try {
      const data = await fetchAvailableModels();
      setModels(data.models);
      setGroqConfigured(data.groqConfigured);
      setModelsLoaded(true);

      // Ensure selected model exists in catalog if models loaded
      if (data.models.length > 0) {
        setSettings((prev) => {
          const exists = data.models.some((m) => m.id === prev.model);
          if (exists) return prev;
          return { ...prev, model: data.models[0].id };
        });
      }
    } catch {
      setModelsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshModels();
  }, [refreshModels]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const selectedModelInfo = useMemo(
    () => models.find((m) => m.id === settings.model),
    [models, settings.model]
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...partial,
      voice: partial.voice ? { ...prev.voice, ...partial.voice } : prev.voice,
      profile: partial.profile ? { ...prev.profile, ...partial.profile } : prev.profile,
    }));
  }, []);

  const stopGenerating = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingMessageId(null);
  }, []);

  const createNewChat = useCallback(() => {
    stopGenerating();
    setErrorBanner(null);
    setActiveConversationId(null);
    setActivePage('chat');
  }, [stopGenerating]);

  const selectConversation = useCallback(
    (id: string) => {
      stopGenerating();
      setErrorBanner(null);
      setActiveConversationId(id);
      setActivePage('chat');
    },
    [stopGenerating]
  );

  const renameConversation = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: trimmed, updatedAt: Date.now() } : c))
    );
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      if (activeConversationId === id) {
        stopGenerating();
      }
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConversationId === id) {
          setActiveConversationId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeConversationId, stopGenerating]
  );

  const clearConversation = useCallback(
    (id: string) => {
      if (activeConversationId === id) {
        stopGenerating();
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, messages: [], updatedAt: Date.now() } : c))
      );
    },
    [activeConversationId, stopGenerating]
  );

  const clearAllConversations = useCallback(() => {
    stopGenerating();
    setConversations([]);
    setActiveConversationId(null);
  }, [stopGenerating]);

  const runAssistantStream = useCallback(
    async (
      convId: string,
      historyForApi: ChatMessage[],
      assistantMsgId: string,
      modelToUse: string,
      onResponseComplete?: (assistantMsg: ChatMessage) => void
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setStreamingMessageId(assistantMsgId);
      setErrorBanner(null);

      let accumulatedText = '';

      try {
        await streamChatCompletion({
          model: modelToUse,
          systemPrompt: settings.systemPrompt,
          temperature: settings.temperature,
          messages: historyForApi,
          signal: controller.signal,
          onToken: (token) => {
            accumulatedText += token;
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== convId) return c;
                return {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: accumulatedText } : m
                  ),
                };
              })
            );
          },
        });

        const completedMsg: ChatMessage = {
          id: assistantMsgId,
          role: 'assistant',
          content: accumulatedText,
          createdAt: Date.now(),
          model: modelToUse,
        };
        if (accumulatedText.trim() && onResponseComplete) {
          onResponseComplete(completedMsg);
        }
      } catch (err) {
        const errorObj = err as Error;
        if (errorObj.name === 'AbortError') {
          // User stopped generation intentionally; keep whatever streamed so far
          if (!accumulatedText.trim()) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? { ...c, messages: c.messages.filter((m) => m.id !== assistantMsgId) }
                  : c
              )
            );
          }
          return;
        }

        const msg = errorObj.message || 'Failed to generate a response.';
        setErrorBanner(msg);
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== convId) return c;
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: accumulatedText
                        ? `${accumulatedText}\n\n---\n*Generation interrupted: ${msg}*`
                        : msg,
                      isError: !accumulatedText,
                    }
                  : m
              ),
            };
          })
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
        setStreamingMessageId(null);
      }
    },
    [settings.systemPrompt, settings.temperature]
  );

  const sendMessage = useCallback(
    async (
      text: string,
      images: ImageAttachment[] = [],
      onResponseComplete?: (assistantMsg: ChatMessage) => void
    ) => {
      if (isStreaming) return;
      const trimmedText = text.trim();
      if (!trimmedText && images.length === 0) return;

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        content: trimmedText,
        images: images.length > 0 ? images : undefined,
        createdAt: now,
      };
      const assistantMsgId = createId('msg');
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        model: settings.model,
      };

      let targetConvId = activeConversationId;
      let historyForApi: ChatMessage[] = [];

      if (!targetConvId) {
        targetConvId = createId('conv');
        const newConv: Conversation = {
          id: targetConvId,
          title: generateTitleFromPrompt(trimmedText, images.length > 0),
          messages: [userMsg, assistantPlaceholder],
          createdAt: now,
          updatedAt: now,
          model: settings.model,
        };
        historyForApi = [userMsg];
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetConvId);
      } else {
        const existing = conversations.find((c) => c.id === targetConvId);
        const existingMessages = existing ? existing.messages : [];
        historyForApi = [...existingMessages, userMsg];

        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== targetConvId) return c;
            const shouldUpdateTitle = c.messages.length === 0 || c.title === 'New Conversation';
            return {
              ...c,
              title: shouldUpdateTitle
                ? generateTitleFromPrompt(trimmedText, images.length > 0)
                : c.title,
              updatedAt: now,
              model: settings.model,
              messages: [...c.messages, userMsg, assistantPlaceholder],
            };
          })
        );
      }

      setActivePage('chat');
      await runAssistantStream(
        targetConvId,
        historyForApi,
        assistantMsgId,
        settings.model,
        onResponseComplete
      );
    },
    [activeConversationId, conversations, isStreaming, runAssistantStream, settings.model]
  );

  const regenerateResponse = useCallback(
    async (assistantMessageId: string) => {
      if (isStreaming || !activeConversation) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx === -1) return;

      const historyBeforeAssistant = activeConversation.messages.slice(0, idx);
      if (historyBeforeAssistant.length === 0) return;

      const newAssistantId = createId('msg');
      const placeholder: ChatMessage = {
        id: newAssistantId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: settings.model,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...historyBeforeAssistant, placeholder],
              }
            : c
        )
      );

      await runAssistantStream(
        activeConversation.id,
        historyBeforeAssistant,
        newAssistantId,
        settings.model
      );
    },
    [activeConversation, isStreaming, runAssistantStream, settings.model]
  );

  const editAndResendMessage = useCallback(
    async (userMessageId: string, newContent: string) => {
      if (isStreaming || !activeConversation) return;
      const trimmed = newContent.trim();
      const idx = activeConversation.messages.findIndex((m) => m.id === userMessageId);
      if (idx === -1) return;

      const targetMsg = activeConversation.messages[idx];
      if (!trimmed && (!targetMsg.images || targetMsg.images.length === 0)) return;

      const updatedUserMsg: ChatMessage = {
        ...targetMsg,
        content: trimmed,
        createdAt: Date.now(),
      };
      const newHistory = [...activeConversation.messages.slice(0, idx), updatedUserMsg];
      const newAssistantId = createId('msg');
      const placeholder: ChatMessage = {
        id: newAssistantId,
        role: 'assistant',
        content: '',
        createdAt: Date.now() + 1,
        model: settings.model,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...newHistory, placeholder],
              }
            : c
        )
      );

      await runAssistantStream(
        activeConversation.id,
        newHistory,
        newAssistantId,
        settings.model
      );
    },
    [activeConversation, isStreaming, runAssistantStream, settings.model]
  );

  const dismissError = useCallback(() => setErrorBanner(null), []);

  const value: ChatContextValue = {
    conversations,
    activeConversationId,
    activeConversation,
    settings,
    models,
    selectedModelInfo,
    groqConfigured,
    modelsLoaded,
    isStreaming,
    streamingMessageId,
    errorBanner,
    sidebarOpen,
    activePage,
    setSidebarOpen,
    setActivePage,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    clearConversation,
    clearAllConversations,
    sendMessage,
    stopGenerating,
    regenerateResponse,
    editAndResendMessage,
    updateSettings,
    refreshModels,
    dismissError,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return ctx;
}

export { DEFAULT_SETTINGS };
