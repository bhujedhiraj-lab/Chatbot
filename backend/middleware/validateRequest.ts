import type { NextFunction, Request, Response } from 'express';
import { isVisionCapableModel } from '../config/models.ts';

export interface TextContentPart {
  type: 'text';
  text: string;
}

export interface ImageUrlContentPart {
  type: 'image_url';
  image_url: {
    url: string;
  };
}

export type MessageContent = string | Array<TextContentPart | ImageUrlContentPart>;

export interface IncomingChatMessage {
  role: 'user' | 'assistant';
  content: MessageContent;
}

export interface ValidatedChatBody {
  model: string;
  systemPrompt?: string;
  temperature?: number;
  messages: IncomingChatMessage[];
}

const ALLOWED_IMAGE_DATA_URI_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{2,120}$/;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per image
const MAX_IMAGES_PER_MESSAGE = 3;
const MAX_MESSAGES = 100;
const MAX_TEXT_LENGTH = 32000;
const MAX_SYSTEM_PROMPT_LENGTH = 8000;

function estimateBase64Bytes(base64Payload: string): number {
  const padding = base64Payload.endsWith('==') ? 2 : base64Payload.endsWith('=') ? 1 : 0;
  return Math.floor((base64Payload.length * 3) / 4) - padding;
}

export function validateChatRequest(req: Request, res: Response, next: NextFunction): void {
  const body = req.body as Partial<ValidatedChatBody> | undefined;

  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_BODY' });
    return;
  }

  const { model, systemPrompt, temperature, messages } = body;

  if (typeof model !== 'string' || !MODEL_ID_REGEX.test(model.trim())) {
    res.status(400).json({ error: 'Please select a valid Groq model identifier.', code: 'INVALID_MODEL' });
    return;
  }

  if (systemPrompt !== undefined) {
    if (typeof systemPrompt !== 'string' || systemPrompt.length > MAX_SYSTEM_PROMPT_LENGTH) {
      res.status(400).json({
        error: `Custom system instructions must be a string under ${MAX_SYSTEM_PROMPT_LENGTH} characters.`,
        code: 'INVALID_SYSTEM_PROMPT',
      });
      return;
    }
  }

  if (temperature !== undefined) {
    if (typeof temperature !== 'number' || Number.isNaN(temperature) || temperature < 0 || temperature > 2) {
      res.status(400).json({ error: 'Temperature must be between 0 and 2.', code: 'INVALID_TEMPERATURE' });
      return;
    }
  }

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    res.status(400).json({
      error: `Conversation must contain between 1 and ${MAX_MESSAGES} messages.`,
      code: 'INVALID_MESSAGES',
    });
    return;
  }

  let includesImages = false;

  for (const msg of messages) {
    if (!msg || typeof msg !== 'object' || (msg.role !== 'user' && msg.role !== 'assistant')) {
      res.status(400).json({ error: 'Each message must have a valid role (user or assistant).', code: 'INVALID_ROLE' });
      return;
    }

    if (typeof msg.content === 'string') {
      if (msg.content.length > MAX_TEXT_LENGTH) {
        res.status(400).json({
          error: `Message text exceeds the ${MAX_TEXT_LENGTH} character limit.`,
          code: 'MESSAGE_TOO_LONG',
        });
        return;
      }
      continue;
    }

    if (!Array.isArray(msg.content) || msg.content.length === 0) {
      res.status(400).json({ error: 'Message content cannot be empty.', code: 'EMPTY_CONTENT' });
      return;
    }

    let imageCount = 0;
    for (const part of msg.content) {
      if (!part || typeof part !== 'object') {
        res.status(400).json({ error: 'Malformed message content part.', code: 'INVALID_PART' });
        return;
      }

      if (part.type === 'text') {
        if (typeof part.text !== 'string' || part.text.length > MAX_TEXT_LENGTH) {
          res.status(400).json({ error: 'Text content part is invalid or too long.', code: 'INVALID_TEXT_PART' });
          return;
        }
      } else if (part.type === 'image_url') {
        imageCount += 1;
        includesImages = true;

        if (imageCount > MAX_IMAGES_PER_MESSAGE) {
          res.status(400).json({
            error: `At most ${MAX_IMAGES_PER_MESSAGE} images can be attached to a single message.`,
            code: 'TOO_MANY_IMAGES',
          });
          return;
        }

        const url = part.image_url?.url;
        if (typeof url !== 'string') {
          res.status(400).json({ error: 'Image attachment is missing data URL.', code: 'INVALID_IMAGE' });
          return;
        }

        const match = ALLOWED_IMAGE_DATA_URI_REGEX.exec(url);
        if (!match) {
          res.status(400).json({
            error: 'Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.',
            code: 'UNSUPPORTED_IMAGE_TYPE',
          });
          return;
        }

        const byteSize = estimateBase64Bytes(match[2]);
        if (byteSize > MAX_IMAGE_BYTES) {
          res.status(400).json({
            error: 'Attached image exceeds the 5 MB size limit.',
            code: 'IMAGE_TOO_LARGE',
          });
          return;
        }
      } else {
        res.status(400).json({ error: 'Unsupported message content type.', code: 'UNSUPPORTED_PART_TYPE' });
        return;
      }
    }
  }

  if (includesImages && !isVisionCapableModel(model.trim())) {
    res.status(400).json({
      error: `Model "${model}" does not support image understanding. Switch to a Groq vision model such as "meta-llama/llama-4-scout-17b-16e-instruct" or "qwen/qwen3.8-27b", or remove the attached image.`,
      code: 'VISION_MODEL_REQUIRED',
    });
    return;
  }

  next();
}
