import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { healthLimit } from './middleware/limits.js';
import { requestLog } from './middleware/requestLog.js';
import { prisma } from './config/db.js';
import { errorDetails, log } from './services/log.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

export const app = express();
// Without this, every visitor behind a proxy shares the proxy's IP and one limit
app.set('trust proxy', env.trustProxy);
app.use(requestLog);
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
// For uptime monitors: also checks that the database answers
app.get('/health/db', healthLimit, async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch (err) {
    log('error', 'database_unreachable', errorDetails(err));
    res.status(503).json({ error: 'Database unreachable' });
  }
});
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);
