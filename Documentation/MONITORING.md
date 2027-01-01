# Logging and monitoring

## Logs
The server writes one JSON object per line. On Render, open the service and choose Logs.

- `request`: method, path, status, time taken and request ID
- `server_error`: the same request ID, with the error and where it happened
- `database_unreachable`, `uncaughtException`, `unhandledRejection`, `alert_failed`

Headers, bodies, query strings and uploaded photos are not logged. Database error messages are left out because they can quote user data. Every response has an `x-request-id` header; search the logs for it.

## Error alerts
Create an incoming webhook in Slack or Discord and set it as `ALERT_WEBHOOK_URL` (on Render: service > Environment). Server errors send at most one message per 5 minutes per server. Keep the URL secret.

## Uptime checks
`.github/workflows/uptime.yml` calls `/health/db` every 30 minutes. To turn it on, add a repository variable named `API_URL` (GitHub > Settings > Secrets and variables > Actions > Variables), for example `https://your-service.onrender.com`, with no trailing slash. Then run it once from Actions > Uptime > Run workflow.

A failed run shows in Actions; check that GitHub notification emails are on. Scheduled runs can start late, and GitHub turns them off in a public repository after 60 days without activity. Use a dedicated uptime service if you need faster alerts.
