export const env = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  // Number of proxies in front of the server. 0 means visitors connect directly.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  alertWebhookUrl: process.env.ALERT_WEBHOOK_URL,
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
};
