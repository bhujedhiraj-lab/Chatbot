export type MessageRole = 'user' | 'assistant';

export interface ImageAttachment {
  id: string;
  dataUrl: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  images?: ImageAttachment[];
  createdAt: number;
  model?: string;
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  model?: string;
}

export interface GroqModelInfo {
  id: string;
  name: string;
  provider: string;
  description: string;
  supportsVision: boolean;
  contextWindow: number;
  speed: 'Instant' | 'Fast' | 'Balanced';
}

export interface VoiceSettings {
  autoSpeakResponses: boolean;
  speechRate: number;
  speechPitch: number;
  voiceURI: string;
  recognitionLang: string;
}

export interface UserProfile {
  name: string;
  role: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  model: string;
  systemPrompt: string;
  temperature: number;
  voice: VoiceSettings;
  profile: UserProfile;
}
