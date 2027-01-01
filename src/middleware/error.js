export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const notFound = (req, res) => res.status(404).json({ error: 'Not found' });

// Prisma error codes that are the caller's mistake
const prismaErrors = {
  P2002: [409, 'Already exists'],
  P2003: [400, 'A referenced record does not exist'],
  P2025: [404, 'Not found'],
};

export function errorHandler(err, req, res, next) {
  if (prismaErrors[err.code]) {
    const [code, message] = prismaErrors[err.code];
    return res.status(code).json({ error: message });
  }
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Server error' : err.message });
}
