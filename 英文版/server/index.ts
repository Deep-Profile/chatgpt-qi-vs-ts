import express from 'express';
import { join } from 'node:path';
import { api } from './routes.js';
import { config } from './config.js';

const app = express();

app.use(express.json({ limit: '512kb' }));
app.use('/api', api);

// 开发期禁用静态资源缓存，否则改完 app.js 刷新还是旧的
app.use(
  express.static(join(process.cwd(), 'public'), {
    etag: false,
    lastModified: false,
    setHeaders(res) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    },
  }),
);

app.use('/api', (_req, res) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: '接口不存在' },
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    const status = (err as { status?: number })?.status;

    if (status && status >= 400 && status < 500) {
      res.status(status).json({
        ok: false,
        error: { code: 'INVALID_REQUEST', message: '请求格式或大小不合法' },
      });
      return;
    }

    console.error(err);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: '服务器内部错误' },
    });
  },
);

app.listen(config.port, 'localhost', () => {
  console.log(`\n  英文标识符版 · http://localhost:${config.port}`);
  console.log(`  模型：${config.model}`);
  console.log(
    config.mock
      ? '  模式：离线演示（没配 DEEPSEEK_API_KEY，回答是本地生成的）\n'
      : '  模式：真实调用 DeepSeek\n',
  );
});
