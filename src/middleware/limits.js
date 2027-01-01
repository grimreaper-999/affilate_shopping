import { rateLimit } from 'express-rate-limit';

// Counted per visitor IP, in this server's memory
const limit = (max, minutes) =>
  rateLimit({ windowMs: minutes * 60 * 1000, limit: max, message: { error: 'Too many requests, please try again later.' } });

export const apiLimit = limit(200, 1); // everything under /api
export const clickLimit = limit(30, 1); // keeps click counts honest
export const outfitWriteLimit = limit(60, 15);
export const healthLimit = limit(30, 1); // each check queries the database
export const tryOnLimit = limit(5, 60); // AI calls cost money
