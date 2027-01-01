import { app } from './app.js';
import { env } from './config/env.js';
import { alert } from './services/alert.js';
import { errorDetails, log } from './services/log.js';

// A crash is logged and reported before the process exits, so the host can restart it
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, async (err) => {
    log('error', event, errorDetails(err));
    await alert(`API crashed: ${event}`);
    process.exit(1);
  });
}

app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
