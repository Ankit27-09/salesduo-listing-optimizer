import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { env } from '../config/env.ts';
import { rootMessage } from '../utils/rootMessage.ts';
import { connectionOptions } from './connectionOptions.ts';

// Resolves to the same file from src/db and from the compiled dist/db
const SCHEMA_FILE = new URL('../../src/db/schema.sql', import.meta.url);

/** Creates the database and tables. Safe to run again: existing data is left untouched. */
async function initDb(): Promise<void> {
  const schema = await readFile(SCHEMA_FILE, 'utf8');
  const connection = await mysql.createConnection({ ...connectionOptions, multipleStatements: true });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\``);
    await connection.query(`USE \`${env.DB_NAME}\``);
    await connection.query(schema);
    console.log(`Database "${env.DB_NAME}" is ready on ${env.DB_HOST}:${env.DB_PORT}`);
  } finally {
    await connection.end();
  }
}

initDb().catch((error: unknown) => {
  console.error(`Database setup failed: ${rootMessage(error)}`);
  process.exit(1); // a rejected login leaves its socket open, which would keep the script running
});
