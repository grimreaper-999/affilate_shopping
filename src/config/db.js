import pg from 'pg';
import { env } from './env.js';

const pool = new pg.Pool({ connectionString: env.databaseUrl });
pool.on('error', (err) => console.error('Database error:', err.message));

export const query = async (text, params) => (await pool.query(text, params)).rows;
