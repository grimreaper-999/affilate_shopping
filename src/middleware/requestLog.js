import { randomUUID } from 'node:crypto';
import { log } from '../services/log.js';

export function requestLog(req, res, next) {
  const start = Date.now();
  const path = req.originalUrl.split('?')[0];
  req.id = randomUUID();
  res.set('x-request-id', req.id);
  res.on('finish', () => {
    // Successful health checks would fill the log
    if (path.startsWith('/health') && res.statusCode < 400) return;
    log('info', 'request', { id: req.id, method: req.method, path, status: res.statusCode, ms: Date.now() - start });
  });
  next();
}
