import Groq from 'groq-sdk';
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';
import {
  CURATED_GROQ_MODELS,
  type GroqModelInfo,
  isExcludedNonChatModel,
  isVisionCapableModel,
} from '../config/models.ts';
import type { IncomingChatMessage } from '../middleware/validateRequest.ts';

function getGroqClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GROQ_API_KEY is not configured on the backend server. Add GROQ_API_KEY to your .env file or AI Studio Secrets and restart the server.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'MISSING_GROQ_API_KEY';
    throw err;
  }
  return new Groq({ apiKey });
}

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export async function listAvailableModels(): Promise<{
  models: GroqModelInfo[];
  groqConfigured: boolean;
  source: 'live' | 'catalog';
}> {
  const configured = isGroqConfigured();
  if (!configured) {
    return {
      models: CURATED_GROQ_MODELS,
      groqConfigured: false,
      source: 'catalog',
    };
  }

  try {
    const groq = getGroqClient();
    const response = await groq.models.list();
    type GroqModelRecord = (typeof response.data)[number] & {
      active?: boolean;
      context_window?: number;
    };
    const rawModels = (response.data ?? []) as GroqModelRecord[];
    const liveModels = rawModels.filter(
      (m) => m.active !== false && !isExcludedNonChatModel(m.id)
    );

    const mergedMap = new Map<string, GroqModelInfo>();

    // Preserve curated metadata first for known recommended models if present in live list
    for (const curated of CURATED_GROQ_MODELS) {
      const foundLive = liveModels.find((lm) => lm.id === curated.id);
      if (foundLive) {
        mergedMap.set(curated.id, {
          ...curated,
          contextWindow: foundLive.context_window ?? curated.contextWindow,
        });
      }
    }

    // Add any other active Groq chat/vision models returned by the account
    for (const live of liveModels) {
      if (!mergedMap.has(live.id)) {
        mergedMap.set(live.id, {
          id: live.id,
          name: live.id,
          provider: live.owned_by || 'Groq',
          description: isVisionCapableModel(live.id)
            ? 'Live Groq multimodal model supporting text and vision.'
            : 'Live Groq text completion model.',
          supportsVision: isVisionCapableModel(live.id),
          contextWindow: live.context_window ?? 32768,
          speed: live.id.includes('8b') || live.id.includes('instant') ? 'Instant' : 'Fast',
        });
      }
    }

    const result = Array.from(mergedMap.values());
    return {
      models: result.length > 0 ? result : CURATED_GROQ_MODELS,
      groqConfigured: true,
      source: result.length > 0 ? 'live' : 'catalog',
    };
  } catch {
    return {
      models: CURATED_GROQ_MODELS,
      groqConfigured: configured,
      source: 'catalog',
    };
  }
}

export interface StreamChatOptions {
  model: string;
  systemPrompt?: string;
  temperature?: number;
  messages: IncomingChatMessage[];
  signal: AbortSignal;
  onToken: (token: string) => void;
  onDone: (meta: { model: string; usage?: unknown }) => void;
}

export async function streamChatCompletion(options: StreamChatOptions): Promise<void> {
  const groq = getGroqClient();

  const defaultSystemPrompt =
    'You are Nuvex AI, an advanced, thoughtful, and articulate personal AI assistant. Provide clear, accurate, well-structured responses using Markdown when helpful.';

  const systemContent = options.systemPrompt?.trim()
    ? options.systemPrompt.trim()
    : defaultSystemPrompt;

  // Normalize message history: if the chosen model is NOT vision-capable,
  // flatten any historical image-containing user messages into text only (current turn already validated).
  const visionEnabled = isVisionCapableModel(options.model);

  const formattedMessages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemContent },
    ...options.messages.map((msg): ChatCompletionMessageParam => {
      if (msg.role === 'assistant') {
        const text =
          typeof msg.content === 'string'
            ? msg.content
            : msg.content
                .filter((p) => p.type === 'text')
                .map((p) => (p as { type: 'text'; text: string }).text)
                .join('\n');
        return { role: 'assistant', content: text };
      }

      if (typeof msg.content === 'string') {
        return { role: 'user', content: msg.content };
      }

      if (!visionEnabled) {
        const textOnly = msg.content
          .filter((p) => p.type === 'text')
          .map((p) => (p as { type: 'text'; text: string }).text)
          .join('\n');
        return {
          role: 'user',
          content: textOnly || '[Previous message included an image]',
        };
      }

      return {
        role: 'user',
        content: msg.content.map((part) => {
          if (part.type === 'text') {
            return { type: 'text' as const, text: part.text };
          }
          return {
            type: 'image_url' as const,
            image_url: { url: part.image_url.url },
          };
        }),
      };
    }),
  ];

  const stream = await groq.chat.completions.create(
    {
      model: options.model,
      messages: formattedMessages,
      temperature: options.temperature ?? 0.7,
      stream: true,
    },
    {
      signal: options.signal,
    }
  );

  let usage: unknown = undefined;

  for await (const chunk of stream) {
    if (options.signal.aborted) {
      break;
    }
    const delta = chunk.choices?.[0]?.delta?.content;
    if (delta) {
      options.onToken(delta);
    }
    if (chunk.x_groq?.usage) {
      usage = chunk.x_groq.usage;
    }
  }

  options.onDone({ model: options.model, usage });
}

export function mapGroqError(error: unknown): { status: number; message: string; code: string } {
  const err = error as {
    status?: number;
    statusCode?: number;
    code?: string;
    message?: string;
    name?: string;
  };

  if (err?.name === 'AbortError' || err?.code === 'ABORT_ERR') {
    return { status: 499, message: 'Generation stopped by user.', code: 'ABORTED' };
  }

  if (err?.code === 'MISSING_GROQ_API_KEY') {
    return {
      status: 503,
      message:
        err.message ||
        'GROQ_API_KEY is missing on the server. Set it in .env or Secrets to enable AI responses.',
      code: 'MISSING_GROQ_API_KEY',
    };
  }

  const status = err?.status ?? err?.statusCode ?? 500;
  const rawMessage = err?.message ?? 'An unexpected error occurred while contacting Groq.';

  if (status === 401) {
    return {
      status: 401,
      message: 'Groq API authentication failed. Please verify your server GROQ_API_KEY.',
      code: 'GROQ_AUTH_ERROR',
    };
  }

  if (status === 429) {
    return {
      status: 429,
      message: 'Groq API rate limit exceeded. Please wait a moment and try again.',
      code: 'GROQ_RATE_LIMIT',
    };
  }

  if (status === 400 || status === 404) {
    return {
      status,
      message: rawMessage.replace(/gsk_[A-Za-z0-9]+/g, '[REDACTED]'),
      code: 'GROQ_BAD_REQUEST',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'Failed to communicate with Groq AI service. Please try again.',
    code: 'GROQ_SERVICE_ERROR',
  };
}
