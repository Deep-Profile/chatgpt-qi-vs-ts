import { Router } from 'express';
import { config } from './config.js';
import { streamDeepSeek, UpstreamError } from './deepseek.js';
import { writeEvent } from './sse.js';
import { computeMetrics } from './metrics.js';
import type { ChatMessage, Role } from './types.js';

export const api = Router();

const VALID_ROLES: Role[] = ['system', 'user', 'assistant'];

const LIMITS = {
  maxMessages: 40,
  maxMessageChars: 8000,
  maxTotalChars: 32000,
};

api.get('/health', (_req, res) => {
  res.json({
    ok: true,
    data: {
      mock: config.mock,
      hasKey: config.apiKey.length > 0,
      model: config.model,
      node: process.version,
    },
  });
});

api.post('/chat', async (req, res) => {
  const messages = req.body?.messages as ChatMessage[] | undefined;
  const model = (req.body?.model as string | undefined) ?? config.model;

  const invalid = validateMessages(messages);
  if (invalid) {
    res.status(400).json({ ok: false, error: { code: 'INVALID_MESSAGES', message: invalid } });
    return;
  }

  // 客户端断开时要真的中断上游，否则会继续烧 token
  const controller = new AbortController();
  res.on('close', () => controller.abort());

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // 防 nginx 缓冲
  res.flushHeaders?.();

  let charCount = 0;

  try {
    await streamDeepSeek(
      messages!,
      model,
      {
        onDelta(text) {
          charCount += text.length;
          writeEvent(res, 'delta', { text });
        },
        onUsage(usage) {
          writeEvent(res, 'usage', usage);
        },
      },
      controller.signal,
    );

    writeEvent(res, 'done', { finish_reason: 'stop', chars: charCount });
  } catch (err) {
    if (controller.signal.aborted) {
      // 用户主动停止，不算错误
      return;
    }

    const isUpstream = err instanceof UpstreamError;
    writeEvent(res, 'error', {
      code: isUpstream ? err.code : 'INTERNAL_ERROR',
      message: isUpstream ? err.message : '服务端出错了',
    });
  } finally {
    res.end();
  }
});

api.post('/metrics', (req, res) => {
  const code = req.body?.code;
  if (typeof code !== 'string') {
    res.status(400).json({ ok: false, error: { code: 'INVALID_CODE', message: '需要 code 字段' } });
    return;
  }

  res.json({ ok: true, data: computeMetrics(code) });
});

function validateMessages(messages: unknown): string | null {
  if (!Array.isArray(messages) || messages.length === 0) {
    return 'messages 必须是非空数组';
  }

  if (messages.length > LIMITS.maxMessages) {
    return `最多 ${LIMITS.maxMessages} 条消息`;
  }

  let total = 0;

  for (const m of messages) {
    if (!m || typeof m !== 'object') return '消息格式不对';

    const { role, content } = m as { role?: unknown; content?: unknown };

    if (typeof role !== 'string' || !VALID_ROLES.includes(role as Role)) {
      return 'role 只能是 system / user / assistant';
    }

    if (typeof content !== 'string') return 'content 必须是字符串';

    if (content.length > LIMITS.maxMessageChars) {
      return `单条消息最多 ${LIMITS.maxMessageChars} 字`;
    }

    total += content.length;
  }

  if (total > LIMITS.maxTotalChars) {
    return `总字数最多 ${LIMITS.maxTotalChars}`;
  }

  return null;
}
