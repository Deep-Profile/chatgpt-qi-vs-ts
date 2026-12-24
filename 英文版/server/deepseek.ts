import { config } from './config.js';
import { parseSSEStream, parseChunk } from './sse.js';
import type { ChatMessage, Usage } from './types.js';

export interface StreamHandlers {
  onDelta(text: string): void;
  onUsage?(usage: Usage): void;
}

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = 'UpstreamError';
  }
}

/**
 * 调 DeepSeek 的 /chat/completions，流式把内容交给 onDelta。
 *
 * 三个必须显式设置的参数，少一个就出问题：
 *   - stream_options.include_usage: 否则拿不到真实 token 数
 *   - thinking.type = 'disabled': 否则流里先来一大段 reasoning_content
 *   - model 只用 deepseek-flash / deepseek-v4-pro: 老 id 已下架
 */
export async function streamDeepSeek(
  messages: ChatMessage[],
  model: string,
  handlers: StreamHandlers,
  signal: AbortSignal,
): Promise<void> {
  if (config.mock) {
    await streamMock(messages, handlers, signal);
    return;
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      stream_options: { include_usage: true },
      thinking: { type: 'disabled' },
      temperature: 0.7,
    }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw toUpstreamError(response.status, text);
  }

  if (!response.body) {
    throw new UpstreamError('上游没有返回响应体', 502, 'EMPTY_BODY');
  }

  let finished = false;

  for await (const event of parseSSEStream(response.body)) {
    if (event.data.trim() === '[DONE]') {
      finished = true;
      break;
    }

    const chunk = parseChunk(event.data);
    if (!chunk) continue;

    const choice = chunk.choices?.[0];

    // 思考模式关掉之后不该有内容，但真来了也不能当正文渲染
    const content = choice?.delta?.content;
    if (content) {
      handlers.onDelta(content);
    }

    if (chunk.usage && handlers.onUsage) {
      handlers.onUsage(chunk.usage);
    }

    if (choice?.finish_reason) {
      finished = true;
    }
  }

  if (!finished) {
    // 流断了但没报错，让前端知道这次回答不完整
    throw new UpstreamError('上游流意外结束', 502, 'STREAM_TRUNCATED');
  }
}

function toUpstreamError(status: number, body: string): UpstreamError {
  const map: Record<number, [string, string]> = {
    401: ['DEEPSEEK_API_KEY 无效或未设置', 'UNAUTHORIZED'],
    402: ['DeepSeek 账户余额不足', 'INSUFFICIENT_BALANCE'],
    429: ['请求太频繁，稍后再试', 'RATE_LIMITED'],
    503: ['DeepSeek 服务繁忙，稍后再试', 'UPSTREAM_BUSY'],
  };

  const hit = map[status];
  if (hit) {
    return new UpstreamError(hit[0], status, hit[1]);
  }

  return new UpstreamError(
    `上游返回 ${status}${body ? '：' + body.slice(0, 200) : ''}`,
    502,
    'UPSTREAM_ERROR',
  );
}

/**
 * 离线假流：没有 Key 时也能跑通全链路，用来演示、录屏、跑验收。
 * 逐字吐一段固定文本，并给出假 usage，保证前端代码路径和真调用完全一致。
 */
async function streamMock(
  messages: ChatMessage[],
  handlers: StreamHandlers,
  signal: AbortSignal,
): Promise<void> {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const question = lastUser?.content?.trim() || '（空问题）';

  const reply =
    `**【离线演示模式】** 当前没有配置 \`DEEPSEEK_API_KEY\`，这段回答是本地生成的。\n\n` +
    `你问的是：「${question}」\n\n` +
    `### 真实模式会是什么样\n\n` +
    `前端收到的字节流格式、打字机效果、usage 统计都和真调用一致，只有内容是假的。\n\n` +
    `\`\`\`bash\n# 接真模型：填 Key 后重启\necho "DEEPSEEK_API_KEY=sk-xxx" >> .env\nnpm run dev\n\`\`\`\n\n` +
    `| 项目 | 离线演示 | 真实调用 |\n` +
    `| --- | --- | --- |\n` +
    `| 内容来源 | 本地生成 | DeepSeek API |\n` +
    `| SSE 格式 | 一致 | 一致 |\n` +
    `| token 统计 | 估算 | 真实 usage |\n\n` +
    `- 流式输出正常\n- Markdown 正常\n- 停止生成正常\n\n` +
    `要接真模型：在 \`.env\` 里填上 \`DEEPSEEK_API_KEY\`，把 \`MOCK\` 设为 \`0\`。`;

  const chars = [...reply];

  for (const ch of chars) {
    if (signal.aborted) return;

    handlers.onDelta(ch);
    // 15ms/字，接近真实模型的吐字速度，方便观察打字机效果
    await sleep(15, signal);
  }

  handlers.onUsage?.({
    prompt_tokens: estimateTokens(messages.map((m) => m.content).join('')),
    completion_tokens: chars.length,
    total_tokens:
      estimateTokens(messages.map((m) => m.content).join('')) + chars.length,
  });
}

/** 粗略估 token：中文约 1 字 1 token，英文约 4 字符 1 token */
function estimateTokens(text: string): number {
  const chinese = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const rest = text.length - chinese;
  return Math.ceil(chinese + rest / 4);
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}
