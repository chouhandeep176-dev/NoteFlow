import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Trust Render / reverse-proxy headers for rate-limiting & secure cookies
app.set('trust proxy', 1);

const allowedOrigins = env.CLIENT_URL.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) return true;
  // Allow Vercel preview & branch deployments for NoteFlow
  if (/^https:\/\/note-?flow[a-z0-9-]*\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  return false;
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', csrfProtection);
app.use('/', csrfProtection);

app.use('/api', apiRoutes);
app.use('/', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
