import { app } from './app.ts';
import { env } from './config/env.ts';
import { pingDatabase } from './db/optimizations.repository.ts';
import { rootMessage } from './utils/rootMessage.ts';

app.listen(env.PORT, async (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${env.PORT}`);

  try {
    await pingDatabase();
    console.log(`MySQL connected (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
  } catch (pingError) {
    // Keep serving: /api/health reports the problem and the pool reconnects by itself
    console.error(`MySQL is not reachable: ${rootMessage(pingError)}. Did you run "npm run db:init"?`);
  }
});
