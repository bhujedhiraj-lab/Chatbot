import React, { useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { DEFAULT_SETTINGS, useChat } from '../context/ChatContext';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import { DEFAULT_SYSTEM_PROMPT } from '../services/storageService';

const RECOGNITION_LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi (India)' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'ja-JP', label: 'Japanese' },
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    models,
    groqConfigured,
    refreshModels,
    conversations,
    clearAllConversations,
  } = useChat();

  const { availableVoices, speakMessage, stopSpeaking, isSpeaking } = useVoiceAssistant(
    settings.voice
  );

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const totalMessages = conversations.reduce((sum, conv) => sum + conv.messages.length, 0);

  const handleRefreshModels = async () => {
    setRefreshing(true);
    await refreshModels();
    setRefreshing(false);
  };

  const handleExportAllJson = () => {
    const payload = JSON.stringify(conversations, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dhiraj-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleTestVoice = () => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speakMessage('settings-voice-test', "Hello! I'm Nuvex AI. Your voice settings are working.");
    }
  };

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1500);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-[#09090B]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-white">
              Workspace Settings
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Configure your theme, Groq AI model, system instructions, voice assistant, and local history.
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
        </div>

        {/* Profile Section */}
        <section className="space-y-4">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            User Profile
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
              >
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={settings.profile.name}
                onChange={(e) => {
                  updateSettings({
                    profile: { ...settings.profile, name: e.target.value },
                  });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3.5 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label
                htmlFor="profile-role"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
              >
                Workspace Label
              </label>
              <input
                id="profile-role"
                type="text"
                value={settings.profile.role}
                onChange={(e) => {
                  updateSettings({
                    profile: { ...settings.profile, role: e.target.value },
                  });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3.5 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </section>

        {/* Theme Section */}
        <section className="space-y-4 pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Appearance
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors ${
                settings.theme === 'dark'
                  ? 'border-emerald-500 bg-emerald-500/5 text-zinc-950 dark:text-white'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#121216] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <Moon className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <div className="text-sm font-semibold">Dark Mode</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Deep obsidian canvas
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors ${
                settings.theme === 'light'
                  ? 'border-emerald-500 bg-emerald-500/5 text-zinc-950 dark:text-white'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-[#121216] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <Sun className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <div className="text-sm font-semibold">Light Mode</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Clean bright surface
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Groq Model & System Instructions */}
        <section className="space-y-4 pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Groq AI Model & Instructions
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {groqConfigured
                  ? 'Connected to backend Groq API.'
                  : 'Server GROQ_API_KEY is not configured yet.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRefreshModels()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Models</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="model-select"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
            >
              Active Model
            </label>
            <select
              id="model-select"
              value={settings.model}
              onChange={(e) => {
                updateSettings({ model: e.target.value });
                flashSaved();
              }}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.supportsVision ? '(Vision + Text)' : '(Text)'}
                </option>
              ))}
            </select>

            <div className="mt-2.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Eye className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                Image uploads require a Vision-capable model (such as Llama 4 Scout Vision or Qwen 3.8 27B Vision).
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="temperature-range"
                className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Creativity (Temperature)
              </label>
              <span className="font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                {settings.temperature.toFixed(1)}
              </span>
            </div>
            <input
              id="temperature-range"
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => {
                updateSettings({ temperature: parseFloat(e.target.value) });
                flashSaved();
              }}
              className="w-full accent-emerald-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="system-prompt"
                className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Custom System Instructions
              </label>
              <button
                type="button"
                onClick={() => {
                  updateSettings({ systemPrompt: DEFAULT_SYSTEM_PROMPT });
                  flashSaved();
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Default</span>
              </button>
            </div>
            <textarea
              id="system-prompt"
              rows={4}
              value={settings.systemPrompt}
              onChange={(e) => {
                updateSettings({ systemPrompt: e.target.value });
                flashSaved();
              }}
              placeholder="Guide how Nuvex AI should respond..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
            />
          </div>
        </section>

        {/* Voice Settings */}
        <section className="space-y-4 pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Voice Assistant
            </h3>
            <button
              type="button"
              onClick={handleTestVoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{isSpeaking ? 'Stop Test' : 'Test Voice'}</span>
            </button>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#121216] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Auto-speak AI responses
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Automatically read responses aloud when streaming completes.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.voice.autoSpeakResponses}
              onChange={(e) =>
                updateSettings({
                  voice: { ...settings.voice, autoSpeakResponses: e.target.checked },
                })
              }
              className="w-4 h-4 accent-emerald-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="speech-lang"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
              >
                Speech Recognition Language
              </label>
              <select
                id="speech-lang"
                value={settings.voice.recognitionLang}
                onChange={(e) =>
                  updateSettings({
                    voice: { ...settings.voice, recognitionLang: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                {RECOGNITION_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tts-voice"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
              >
                Playback Voice
              </label>
              <select
                id="tts-voice"
                value={settings.voice.voiceURI}
                onChange={(e) =>
                  updateSettings({
                    voice: { ...settings.voice, voiceURI: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141418] px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">System Default Voice</option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="speech-rate"
                  className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Speech Speed
                </label>
                <span className="font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                  {settings.voice.speechRate.toFixed(1)}x
                </span>
              </div>
              <input
                id="speech-rate"
                type="range"
                min="0.7"
                max="1.6"
                step="0.1"
                value={settings.voice.speechRate}
                onChange={(e) =>
                  updateSettings({
                    voice: { ...settings.voice, speechRate: parseFloat(e.target.value) },
                  })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="speech-pitch"
                  className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Voice Pitch
                </label>
                <span className="font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                  {settings.voice.speechPitch.toFixed(1)}
                </span>
              </div>
              <input
                id="speech-pitch"
                type="range"
                min="0.7"
                max="1.4"
                step="0.1"
                value={settings.voice.speechPitch}
                onChange={(e) =>
                  updateSettings({
                    voice: { ...settings.voice, speechPitch: parseFloat(e.target.value) },
                  })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </div>
        </section>

        {/* Chat History Management */}
        <section className="space-y-4 pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Chat History Management
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                {conversations.length} conversations · {totalMessages} total messages stored locally
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportAllJson}
                disabled={conversations.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Backup JSON</span>
              </button>

              {confirmClearAll ? (
                <div className="flex items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearAllConversations();
                      setConfirmClearAll(false);
                    }}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                  >
                    Delete All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  disabled={conversations.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All History</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* About Nuvex AI */}
        <section className="space-y-3 pt-6 border-t border-zinc-200 dark:border-zinc-800 pb-8">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              About Nuvex AI
            </h3>
            <button
              type="button"
              onClick={() => updateSettings(DEFAULT_SETTINGS)}
              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Reset All Settings
            </button>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Nuvex AI is a full-stack personal AI assistant built with React, Tailwind CSS, Node.js, and Express, powered by Groq streaming chat and vision APIs. Conversation history is persisted in browser local storage and can be exported anytime as Markdown, plain text, or JSON.
          </p>
        </section>
      </div>
    </div>
  );
};
