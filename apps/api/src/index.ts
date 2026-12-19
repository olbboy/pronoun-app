import { createApiApp } from './app.ts';
import { D1Repository } from './repositories/d1-repository.ts';

export interface WorkerEnv {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  ENVIRONMENT?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const allowedOrigins = (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const app = createApiApp({
      repo: new D1Repository(env.DB),
      allowedOrigins,
    });
    return app.fetch(request, env, ctx);
  },
};
