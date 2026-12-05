export interface GroqModelInfo {
  id: string;
  name: string;
  provider: string;
  description: string;
  supportsVision: boolean;
  contextWindow: number;
  speed: 'Instant' | 'Fast' | 'Balanced';
}

export const CURATED_GROQ_MODELS: GroqModelInfo[] = [
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B Versatile',
    provider: 'Meta',
    description: 'Flagship general-purpose reasoning, coding, and writing model.',
    supportsVision: false,
    contextWindow: 131072,
    speed: 'Fast',
  },
  {
    id: 'llama-3.1-8b-instant',
    name: 'Llama 3.1 8B Instant',
    provider: 'Meta',
    description: 'Ultra-low latency responses for quick questions and summaries.',
    supportsVision: false,
    contextWindow: 131072,
    speed: 'Instant',
  },
  {
    id: 'openai/gpt-oss-120b',
    name: 'GPT-OSS 120B',
    provider: 'OpenAI',
    description: 'High-capacity open-weight model for complex synthesis and analysis.',
    supportsVision: false,
    contextWindow: 131072,
    speed: 'Balanced',
  },
  {
    id: 'openai/gpt-oss-20b',
    name: 'GPT-OSS 20B',
    provider: 'OpenAI',
    description: 'Fast open-weight reasoning model for everyday productivity.',
    supportsVision: false,
    contextWindow: 131072,
    speed: 'Fast',
  },
  {
    id: 'meta-llama/llama-4-scout-17b-16e-instruct',
    name: 'Llama 4 Scout 17B Vision',
    provider: 'Meta',
    description: 'Multimodal model supporting text and image understanding.',
    supportsVision: true,
    contextWindow: 131072,
    speed: 'Fast',
  },
  {
    id: 'meta-llama/llama-4-maverick-17b-128e-instruct',
    name: 'Llama 4 Maverick 17B Vision',
    provider: 'Meta',
    description: 'High-precision multimodal model for visual analysis and reasoning.',
    supportsVision: true,
    contextWindow: 131072,
    speed: 'Balanced',
  },
  {
    id: 'qwen/qwen3.8-27b',
    name: 'Qwen 3.8 27B Vision',
    provider: 'Qwen',
    description: 'Multimodal text and vision model for OCR, diagrams, and image Q&A.',
    supportsVision: true,
    contextWindow: 131072,
    speed: 'Balanced',
  },
];

const VISION_MODEL_PATTERNS = [
  'llama-4-scout',
  'llama-4-maverick',
  'qwen3.8',
  'vision',
  'muse-spark',
  'llava',
];

export function isVisionCapableModel(modelId: string): boolean {
  const normalized = modelId.toLowerCase();
  const curated = CURATED_GROQ_MODELS.find((m) => m.id.toLowerCase() === normalized);
  if (curated) {
    return curated.supportsVision;
  }
  return VISION_MODEL_PATTERNS.some((pattern) => normalized.includes(pattern));
}

export function isExcludedNonChatModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  return (
    lower.includes('whisper') ||
    lower.includes('guard') ||
    lower.includes('tts') ||
    lower.includes('orpheus') ||
    lower.includes('playai')
  );
}
