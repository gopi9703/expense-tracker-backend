// import 'dotenv/config';
// import { drizzle } from 'drizzle-orm/node-postgres';

// const expensesDatabase = drizzle(process.env.DATABASE_URL);

// export default expensesDatabase;


import 'dotenv/config';

import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is missing');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});

const expensesDatabase = drizzle(pool);

export default expensesDatabase;