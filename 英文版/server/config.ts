import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 极简 .env 读取。不引 dotenv，少一个依赖。
 * 只在文件存在时读，读不到就用 process.env 里的值。
 */
function loadEnvFile(): void {
  const path = join(process.cwd(), '.env');
  if (!existsSync(path)) return;

  for (const rawLine of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eq = line.indexOf('=');
    if (eq < 0) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();

    // 去掉可能的引号
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

export const config = {
  port: Number(process.env.PORT ?? 8788),
  apiKey: (process.env.DEEPSEEK_API_KEY ?? '').trim(),
  // 只用现在还有效的模型 id。deepseek-chat / deepseek-reasoner 已于 2026-07-24 下架。
  model: (process.env.DEEPSEEK_MODEL ?? 'deepseek-flash').trim(),
  baseUrl: 'https://api.deepseek.com',
  /** 没有 key 或者显式设了 MOCK=1，都走离线假流 */
  get mock(): boolean {
    return process.env.MOCK === '1' || this.apiKey.length === 0;
  },
};
