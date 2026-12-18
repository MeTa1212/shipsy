import { query } from '../config/db.js';
import { respond } from './respond.js';
export const listStores = respond(
  async () => (await query('SELECT * FROM stores ORDER BY id')).rows,
);
