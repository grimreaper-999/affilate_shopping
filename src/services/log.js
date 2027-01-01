// One JSON object per line. Never pass headers, bodies, query strings or uploads in here.
export function log(level, event, details = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...details });
  (level === 'error' ? console.error : console.log)(line);
}

export function errorDetails(err) {
  return {
    name: err?.name,
    code: err?.code,
    // Database error messages can quote the values in a query, so they are left out
    message: err?.name?.startsWith('Prisma') ? undefined : err?.message,
    stack: err?.stack?.split('\n').filter((l) => l.trimStart().startsWith('at ')).slice(0, 10),
  };
}
