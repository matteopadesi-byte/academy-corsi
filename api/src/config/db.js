import pg from 'pg';
import { config } from './env.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });
