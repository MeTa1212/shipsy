import { pool } from '../config/db.js';
import { seed } from './demo.js';
try {
  await seed();
  console.log('Nagpur demo data ready');
} finally {
  await pool.end();
}
