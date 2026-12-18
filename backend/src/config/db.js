import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

/**
 * Shared PostgreSQL connection pool.
 */
export const pool = new Pool({
  connectionString: env.databaseUrl,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Execute a parameterized SQL query against the pool.
 * @param {string} text - SQL query string
 * @param {Array} [params] - Bound query parameters
 * @returns {Promise<pg.QueryResult>}
 */
export const query = (text, params = []) => pool.query(text, params);

export default pool;

// One dispatch queue for this small fleet. Take the lock before reading capacity
// so READ COMMITTED sees the previous transaction's changes after waiting.
export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(81023)');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
