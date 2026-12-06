
import type { ChatMessage, GroqModelInfo } from '../types/chat';

const API_BASE_URL = 'https://nuvex-ai-backend.onrender.com';

export interface ModelsResponse {
  models: GroqModelInfo[];
  groqConfigured: boolean;
  source: 'live' | 'catalog';
}

export async function fetchAvailableModels(): Promise<ModelsResponse> {
  const res = await fetch(`${API_BASE_URL}/api/models`);

  if (!res.ok) {
    throw new Error('Failed to load available Groq models from server.');
  }

  return (await res.json()) as ModelsResponse;
}

export interface StreamChatParams {
  model: string;
  systemPrompt: string;
  temperature: number;
  messages: ChatMessage[];
  signal: AbortSignal;
  onToken: (token: string) => void;
}

function serializeMessagesForApi(messages: ChatMessage[]) {
  return messages
    .filter((m) => !m.isError)
    .map((msg) => {
      if (msg.role === 'assistant' || !msg.images || msg.images.length === 0) {
        return {
          role: msg.role,
          content: msg.content,
        };
      }

      const parts: Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string } }
      > = [];

      if (msg.content.trim()) {
        parts.push({ type: 'text', text: msg.content });
      } else {
        parts.push({ type: 'text', text: 'Analyze the attached image(s).' });
      }

      for (const img of msg.images) {
        parts.push({
          type: 'image_url',
          image_url: { url: img.dataUrl },
        });
      }

      return {
        role: msg.role,
        content: parts,
      };
    });
}

export async function streamChatCompletion({
  model,
  systemPrompt,
  temperature,
  messages,
  signal,
  onToken,
}: StreamChatParams): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      systemPrompt,
      temperature,
      messages: serializeMessagesForApi(messages),
    }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;

    try {
      const errData = (await response.json()) as { error?: string };
      if (errData?.error) {
        errorMessage = errData.error;
      }
    } catch {
      // Ignore JSON parse fallback
    }

    throw new Error(errorMessage);
  }

  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error('Streaming response body is unavailable in this browser.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;

      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      let parsed: {
        type?: 'token' | 'done' | 'error';
        content?: string;
        error?: string;
      };

      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Groq streaming failed.');
      }

      if (parsed.type === 'token' && typeof parsed.content === 'string') {
        onToken(parsed.content);
      }
    }
  }
}
