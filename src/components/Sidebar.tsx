import React, { useMemo, useState } from 'react';
import {
  Check,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import type { Conversation } from '../types/chat';
import { BrandMark } from './BrandMark';

type DateGroupLabel = 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older';

function getDateGroup(timestamp: number): DateGroupLabel {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (timestamp >= startOfToday) return 'Today';
  if (timestamp >= startOfToday - oneDayMs) return 'Yesterday';
  if (timestamp >= startOfToday - 7 * oneDayMs) return 'Previous 7 Days';
  return 'Older';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Sidebar: React.FC = () => {
  const {
    conversations,
    activeConversationId,
    settings,
    sidebarOpen,
    activePage,
    setSidebarOpen,
    setActivePage,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    updateSettings,
  } = useChat();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (conv) =>
        conv.title.toLowerCase().includes(q) ||
        conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const groupedConversations = useMemo(() => {
    const groups: Record<DateGroupLabel, Conversation[]> = {
      Today: [],
      Yesterday: [],
      'Previous 7 Days': [],
      Older: [],
    };
    for (const conv of filteredConversations) {
      groups[getDateGroup(conv.updatedAt)].push(conv);
    }
    return groups;
  }, [filteredConversations]);

  const handleStartRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      renameConversation(id, editTitle);
    }
    setEditingId(null);
  };

  const handleSelectConversation = (id: string) => {
    selectConversation(id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const groupOrder: DateGroupLabel[] = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'];

  return (
    <>
      {/* Mobile/Tablet Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col w-[272px] shrink-0 border-r border-zinc-200 dark:border-zinc-800/90 bg-zinc-50 dark:bg-[#0D0D10] transition-transform duration-200 ease-out ${
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:hidden'
        }`}
        aria-label="Chat history and navigation"
      >
        {/* Top Brand + Collapse */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-200/70 dark:border-zinc-800/70">
          <button
            type="button"
            onClick={() => {
              createNewChat();
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
          >
            <BrandMark size={26} />
            <span className="font-display text-base font-semibold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap">
              Nuvex AI
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/80 transition-colors"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat + Search */}
        <div className="p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              createNewChat();
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white font-medium text-sm transition-colors shadow-xs"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>New Chat</span>
            </span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search chat history"
              className="w-full pl-8 pr-8 py-2 rounded-xl text-xs bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations List Grouped by Date */}
        <div className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-4">
          {filteredConversations.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-zinc-500 dark:text-zinc-500">
              {searchQuery
                ? 'No matching conversations found.'
                : 'Your recent conversations will appear here.'}
            </div>
          ) : (
            groupOrder.map((groupName) => {
              const items = groupedConversations[groupName];
              if (items.length === 0) return null;

              return (
                <div key={groupName} className="space-y-1">
                  <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                    {groupName}
                  </div>
                  {items.map((conv) => {
                    const isActive =
                      activePage === 'chat' && conv.id === activeConversationId;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center rounded-xl transition-colors ${
                          isActive
                            ? 'bg-zinc-200/80 dark:bg-zinc-800/90 text-zinc-950 dark:text-white'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
                        }`}
                      >
                        {isEditing ? (
                          <div className="flex items-center gap-1 w-full px-2 py-1.5">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(conv.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              aria-label="Rename conversation"
                              className="flex-1 min-w-0 bg-white dark:bg-zinc-900 border border-emerald-500 rounded-lg px-2 py-1 text-xs text-zinc-900 dark:text-white focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRename(conv.id)}
                              className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md"
                              aria-label="Confirm rename"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md"
                              aria-label="Cancel rename"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSelectConversation(conv.id)}
                              className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                              <span className="truncate">{conv.title}</span>
                            </button>

                            <div className="flex items-center pr-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={(e) => handleStartRename(conv, e)}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-300/60 dark:hover:bg-zinc-700/70 transition-colors"
                                aria-label={`Rename ${conv.title}`}
                                title="Rename"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteConversation(conv.id);
                                }}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 hover:bg-zinc-300/60 dark:hover:bg-zinc-700/70 transition-colors"
                                aria-label={`Delete ${conv.title}`}
                                title="Delete"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Footer: Theme, Settings, Profile */}
        <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 transition-colors"
              aria-label="Toggle color theme"
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-zinc-600" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActivePage(activePage === 'settings' ? 'chat' : 'settings');
                if (window.innerWidth < 1024) setSidebarOpen(false);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                activePage === 'settings'
                  ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70'
              }`}
              aria-label="Open settings"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setActivePage('settings');
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors text-left"
            aria-label="User profile and workspace settings"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {getInitials(settings.profile.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {settings.profile.name || 'Dhiraj'}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {settings.profile.role || 'Personal Workspace'}
              </div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};
