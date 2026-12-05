import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  PanelLeftOpen,
  Plus,
  Trash2,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import {
  exportConversationAsMarkdown,
  exportConversationAsText,
} from '../services/storageService';

export const ChatHeader: React.FC = () => {
  const {
    sidebarOpen,
    setSidebarOpen,
    activePage,
    setActivePage,
    activeConversation,
    models,
    settings,
    updateSettings,
    createNewChat,
    clearConversation,
  } = useChat();

  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentModel = models.find((m) => m.id === settings.model);

  return (
    <header className="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 h-14 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-[#09090B]/80 backdrop-blur-md z-20">
      {/* Left Zone: Sidebar toggle + Model selector or Settings title */}
      <div className="flex items-center gap-2.5 min-w-0">
        {!sidebarOpen && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
              aria-label="Open sidebar"
              title="Open sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={createNewChat}
              className="p-2 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
              aria-label="New chat"
              title="New chat"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}

        {activePage === 'settings' ? (
          <div className="flex items-center gap-3">
            <h1 className="font-display text-sm sm:text-base font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
              Settings
            </h1>
            <button
              type="button"
              onClick={() => setActivePage('chat')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Back to Chat
            </button>
          </div>
        ) : (
          <div className="relative" ref={modelMenuRef}>
            <button
              type="button"
              onClick={() => setModelMenuOpen((v) => !v)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-sm font-medium text-zinc-900 dark:text-zinc-100 transition-colors max-w-[240px] sm:max-w-xs"
              aria-haspopup="listbox"
              aria-expanded={modelMenuOpen}
            >
              <span className="font-display font-semibold truncate">
                {currentModel?.name ?? settings.model}
              </span>
              {currentModel?.supportsVision && (
                <Eye
                  className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                  aria-label="Supports image vision"
                />
              )}
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            </button>

            {modelMenuOpen && (
              <div
                className="absolute left-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] shadow-xl p-1.5 z-50 max-h-96 overflow-y-auto"
                role="listbox"
                aria-label="Select Groq model"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Groq Models
                </div>
                {models.map((model) => {
                  const selected = model.id === settings.model;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => {
                        updateSettings({ model: model.id });
                        setModelMenuOpen(false);
                      }}
                      className={`w-full flex items-start justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors ${
                        selected
                          ? 'bg-zinc-100 dark:bg-zinc-800/90 text-zinc-950 dark:text-white'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-800 dark:text-zinc-200'
                      }`}
                      role="option"
                      aria-selected={selected}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <span className="truncate">{model.name}</span>
                          {model.supportsVision && (
                            <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                              · Vision
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                          {model.description}
                        </p>
                      </div>
                      {selected && <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Zone: Active conversation export & clear */}
      {activePage === 'chat' && activeConversation && activeConversation.messages.length > 0 && (
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              aria-label="Export conversation"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] shadow-lg p-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    exportConversationAsMarkdown(activeConversation);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Export Markdown (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportConversationAsText(activeConversation);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Export Plain Text (.txt)</span>
                </button>
              </div>
            )}
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-1 rounded-lg bg-red-500/10 px-2 py-1">
              <button
                type="button"
                onClick={() => {
                  clearConversation(activeConversation.id);
                  setConfirmClear(false);
                }}
                className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Confirm Clear
              </button>
              <span className="text-zinc-400">·</span>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-red-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              aria-label="Clear conversation messages"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
