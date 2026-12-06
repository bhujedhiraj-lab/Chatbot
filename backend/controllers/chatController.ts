import type { Request, Response } from 'express';
import type { ValidatedChatBody } from '../middleware/validateRequest.ts';
import {
  isGroqConfigured,
  listAvailableModels,
  mapGroqError,
  streamChatCompletion,
} from '../services/groqService.ts';

export function getHealth(_req: Request, res: Response): void {
  res.json({
    ok: true,
    service: 'Nuvex AI API',
    groqConfigured: isGroqConfigured(),
  });
}

export async function getModels(_req: Request, res: Response): Promise<void> {
  const data = await listAvailableModels();
  res.json(data);
}

export async function streamChat(req: Request, res: Response): Promise<void> {
  const body = req.body as ValidatedChatBody;
  const abortController = new AbortController();

  req.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    await streamChatCompletion({
      model: body.model.trim(),
      systemPrompt: body.systemPrompt,
      temperature: body.temperature,
      messages: body.messages,
      signal: abortController.signal,
      onToken: (token) => {
        sendEvent({ type: 'token', content: token });
      },
      onDone: (meta) => {
        sendEvent({ type: 'done', model: meta.model, usage: meta.usage });
      },
    });
    if (!res.writableEnded) {
      res.end();
    }
  } catch (error) {
    const mapped = mapGroqError(error);
    if (mapped.code !== 'ABORTED') {
      sendEvent({
        type: 'error',
        error: mapped.message,
        code: mapped.code,
        status: mapped.status,
      });
    }
    if (!res.writableEnded) {
      res.end();
    }
  }
}
