import type { ConnectionOptions } from 'mysql2/promise';
import { env } from '../config/env.ts';

/** MySQL settings shared by the app's pool and the one-off setup script. */
export const connectionOptions: ConnectionOptions = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  ssl: env.DB_SSL ? { minVersion: 'TLSv1.2' } : undefined,
  // MySQL 8 password logins need this without TLS, which is only for localhost or a private network
  allowPublicKeyRetrieval: !env.DB_SSL,
  connectTimeout: 20_000,
};
