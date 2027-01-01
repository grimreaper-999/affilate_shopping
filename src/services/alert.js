import { env } from '../config/env.js';
import { errorDetails, log } from './log.js';

const QUIET_MS = 5 * 60 * 1000; // at most one message per 5 minutes
let lastSent = -Infinity;

// Posts to a Slack or Discord webhook. Sends no error message or user data.
export async function alert(summary, now = Date.now()) {
  if (!env.alertWebhookUrl || now - lastSent < QUIET_MS) return;
  lastSent = now;
  try {
    const res = await fetch(env.alertWebhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: summary, content: summary }), // Slack reads text, Discord content
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) log('warn', 'alert_failed', { status: res.status });
  } catch (err) {
    log('warn', 'alert_failed', { name: errorDetails(err).name });
  }
}
