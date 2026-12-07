import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import { createAiAdapter, llmEnabled } from './ai/index.js';
import { createCourseRanker } from './ai/course-ranking.js';
import { createIlmuResumeClient } from './ai/ilmu-resume.js';
import { createDeepSeekOcrClient } from './ai/deepseek-ocr.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, AppError } from './middleware/errors.js';
import { notFound } from './middleware/not-found.js';
import { sessionsRouter } from './routes/sessions.js';
import { catalogueRouter } from './routes/catalogue.js';
import { devRouter } from './routes/dev.js';
import { profileRouter } from './routes/profile.js';
import { careersRouter } from './routes/careers.js';
import { trainingRouter } from './routes/training.js';
import { roadmapRouter } from './routes/roadmap.js';
import { aiRouter } from './routes/ai.js';
import { createRoadmapPlanner } from './ai/roadmap-plan.js';
import { parseResumeRouter } from './routes/parse-resume.js';
import { catalogueInfo } from './services/course-catalogue.js';

function cors(config) {
  const allowed = String(config.frontendOrigin || '').split(',').map(origin => origin.trim()).filter(Boolean);
  return (req, res, next) => {
    const origin = req.get('origin');
    if (origin && allowed.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  };
}

function rateLimiter({ perMinute }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? 'unknown';
    const entry = hits.get(key);
    if (!entry || now - entry.start > 60_000) {
      hits.set(key, { start: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > perMinute) {
      return next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Try again shortly.'));
    }
    return next();
  };
}

export function createApp({
  db,
  config,
  supabaseAuth = null,
  ai = createAiAdapter(config),
  // Resume parsing: ILMU when the LLM is configured, otherwise DeepSeek OCR if its key is set.
  deepseek = llmEnabled(config)
    ? createIlmuResumeClient(config.ai)
    : (config.deepseek.apiKey ? createDeepSeekOcrClient(config.deepseek) : null),
  // The roadmap text is written by ILMU when the LLM adapter is active, otherwise by DeepSeek if configured.
  // Resume parsing stays on DeepSeek either way.
  roadmapPlanner = typeof ai.completeJson === 'function'
    ? createRoadmapPlanner(ai, { timeoutMs: Math.max(config.deepseek.planTimeoutMs, config.ai.timeoutMs) })
    : (typeof deepseek?.completeJson === 'function' ? createRoadmapPlanner(deepseek, { timeoutMs: config.deepseek.planTimeoutMs }) : null),
  courseRanker = config.ai.provider === 'ilmu' && config.ai.apiKey && typeof ai.completeJson === 'function'
    ? createCourseRanker(ai)
    : null
}) {
  const app = express();
  app.locals.db = db;
  app.locals.config = config;
  app.locals.supabaseAuth = supabaseAuth;
  app.locals.ai = ai;
  app.locals.courseRanker = courseRanker;
  app.locals.deepseek = deepseek;
  app.locals.roadmapPlanner = roadmapPlanner;

  app.disable('x-powered-by');
  app.use((req, _res, next) => {
    req.id = crypto.randomUUID();
    next();
  });
  app.use(cors(config));
  app.use(express.json({ limit: config.payloadLimit }));

  if (config.rateLimit.enabled) app.use(rateLimiter(config.rateLimit));

  const health = async (req, res, next) => {
    try {
      await req.app.locals.db.prepare('SELECT 1 AS ok').get();
      res.json({ data: { status: 'ok', db: 'ok', catalogue: catalogueInfo() } });
    } catch (error) {
      next(error);
    }
  };
  app.get('/health', health);
  app.get('/api/health', health);

  app.use('/api', sessionsRouter());
  app.use('/api', catalogueRouter());
  app.use('/api', devRouter());

  const protectedRouter = Router();
  protectedRouter.use(requireAuth);
  protectedRouter.use(profileRouter());
  protectedRouter.use(careersRouter());
  protectedRouter.use(trainingRouter());
  protectedRouter.use(roadmapRouter());
  protectedRouter.use(aiRouter());
  protectedRouter.use(parseResumeRouter(config));
  app.use('/api', protectedRouter);

  if (config.staticDir && fs.existsSync(config.staticDir)) {
    app.use(express.static(config.staticDir));
    const indexFile = path.join(config.staticDir, 'index.html');
    if (fs.existsSync(indexFile)) {
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api') || !req.accepts('html')) return next();
        return res.sendFile(indexFile);
      });
    }
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
