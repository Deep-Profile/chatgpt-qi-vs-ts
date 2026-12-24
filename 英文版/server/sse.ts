import type { DeepSeekChunk } from './types.js';

export interface ParsedEvent {
  event: string;
  data: string;
}

/**
 * 把上游 SSE 的原始字节流，切成一条条事件。
 *
 * 为什么不用现成库：SSE 的分帧规则简单到不值得引依赖，而流式解析
 * 出错（丢半行、跨 chunk 断字）恰恰是最难查的 bug，自己写反而看得清。
 */
export async function* parseSSEStream(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<ParsedEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8');

  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // stream: true 保证多字节 UTF-8 字符跨 chunk 时不被截断成乱码
      buffer += decoder.decode(value, { stream: true });

      // SSE 用 \n\n 分隔事件；\r\n\r\n 也要兼容
      let boundary = findBoundary(buffer);
      while (boundary !== null) {
        const rawBlock = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary.length);

        const parsed = parseBlock(rawBlock);
        if (parsed) {
          yield parsed;
        }

        boundary = findBoundary(buffer);
      }
    }

    // 流结束，把残留的半个事件也吐出去（有些服务端不发末尾空行）
    const tail = parseBlock(buffer);
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
  }
}

function findBoundary(buffer: string): { index: number; length: number } | null {
  const lf = buffer.indexOf('\n\n');
  const crlf = buffer.indexOf('\r\n\r\n');

  if (lf < 0 && crlf < 0) return null;
  if (crlf >= 0 && (lf < 0 || crlf < lf)) return { index: crlf, length: 4 };
  return { index: lf, length: 2 };
}

function parseBlock(rawBlock: string): ParsedEvent | null {
  const lines = rawBlock.split(/\r?\n/);
  const dataLines: string[] = [];
  let eventName = '';

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue; // 空行和注释（心跳）

    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    // 规范：冒号后若有一个空格，去掉它
    let value = colon < 0 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);

    if (field === 'event') {
      eventName = value;
    } else if (field === 'data') {
      dataLines.push(value);
    }
  }

  if (dataLines.length === 0) return null;

  return { event: eventName || 'message', data: dataLines.join('\n') };
}

/** 把上游一条事件里的 JSON 解析成 chunk；解析不了返回 null（比如 [DONE]） */
export function parseChunk(data: string): DeepSeekChunk | null {
  const trimmed = data.trim();
  if (!trimmed || trimmed === '[DONE]') return null;

  try {
    return JSON.parse(trimmed) as DeepSeekChunk;
  } catch {
    return null;
  }
}

/** 往本地响应里写一帧 SSE */
export function writeEvent(
  res: { write(chunk: string): void },
  event: string,
  data: unknown,
): void {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  res.write(`event: ${event}\n`);
  res.write(`data: ${payload}\n\n`);
}
