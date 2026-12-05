import type { AppSettings, Conversation } from '../types/chat';

const CONVERSATIONS_KEY = 'dhiraj_ai_conversations_v1';
const ACTIVE_CONV_KEY = 'dhiraj_ai_active_conv_v1';
const SETTINGS_KEY = 'dhiraj_ai_settings_v1';

export const DEFAULT_SYSTEM_PROMPT =
  'You are Nuvex AI, a capable, thoughtful, and concise personal AI assistant. Use clear Markdown structure, accurate code blocks, and direct answers.';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  model: 'llama-3.3-70b-versatile',
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.7,
  voice: {
    autoSpeakResponses: false,
    speechRate: 1.0,
    speechPitch: 1.0,
    voiceURI: '',
    recognitionLang: 'en-US',
  },
  profile: {
    name: 'Dhiraj',
    role: 'Personal Workspace',
  },
};

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): boolean {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveConversationId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CONV_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CONV_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CONV_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      voice: {
        ...DEFAULT_SETTINGS.voice,
        ...(parsed.voice ?? {}),
      },
      profile: {
        ...DEFAULT_SETTINGS.profile,
        ...(parsed.profile ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'dhiraj-ai-chat'
  );
}

export function exportConversationAsMarkdown(conversation: Conversation): void {
  const lines: string[] = [
    `# ${conversation.title}`,
    '',
    `Exported from Nuvex AI · ${new Date().toLocaleString()}`,
    '',
    '---',
    '',
  ];

  for (const msg of conversation.messages) {
    const sender = msg.role === 'user' ? 'You' : 'Nuvex AI';
    const time = new Date(msg.createdAt).toLocaleString();
    const modelNote = msg.model ? ` · ${msg.model}` : '';
    lines.push(`### ${sender} (${time}${modelNote})`);
    lines.push('');
    if (msg.images && msg.images.length > 0) {
      lines.push(`*[Attached ${msg.images.length} image(s)]*`);
      lines.push('');
    }
    lines.push(msg.content);
    lines.push('');
  }

  triggerFileDownload(
    lines.join('\n'),
    `${sanitizeFilename(conversation.title)}.md`,
    'text/markdown;charset=utf-8'
  );
}

export function exportConversationAsText(conversation: Conversation): void {
  const lines: string[] = [
    `${conversation.title}`,
    `Exported from Nuvex AI (${new Date().toLocaleString()})`,
    '='.repeat(50),
    '',
  ];

  for (const msg of conversation.messages) {
    const sender = msg.role === 'user' ? 'You' : 'Nuvex AI';
    const time = new Date(msg.createdAt).toLocaleString();
    lines.push(`[${sender} - ${time}]`);
    if (msg.images && msg.images.length > 0) {
      lines.push(`(Attached ${msg.images.length} image(s))`);
    }
    lines.push(msg.content);
    lines.push('');
    lines.push('-'.repeat(40));
    lines.push('');
  }

  triggerFileDownload(
    lines.join('\n'),
    `${sanitizeFilename(conversation.title)}.txt`,
    'text/plain;charset=utf-8'
  );
}
