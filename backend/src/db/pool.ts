import mysql, { type ExecuteValues, type QueryResult } from 'mysql2/promise';
import { env } from '../config/env.ts';
import { AppError } from '../utils/AppError.ts';
import { connectionOptions } from './connectionOptions.ts';

const pool = mysql.createPool({
  ...connectionOptions,
  database: env.DB_NAME,
  connectionLimit: 10,
  // Release idle connections so a hosted database is allowed to sleep
  maxIdle: 2,
  idleTimeout: 60_000,
  timezone: 'Z',
});

// `timezone: 'Z'` tells the driver to read timestamps as UTC, so the session must send UTC too
pool.on('connection', (connection) => connection.query("SET time_zone = '+00:00'"));

/** Runs a parameterized query. Driver errors are logged here and hidden from API clients. */
export async function query<Result extends QueryResult>(
  sql: string,
  params: ExecuteValues[] = [],
): Promise<Result> {
  try {
    const [result] = await pool.execute<Result>(sql, params);
    return result;
  } catch (error) {
    throw new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'The database is not responding. Please try again shortly.',
      { cause: error },
    );
  }
}
