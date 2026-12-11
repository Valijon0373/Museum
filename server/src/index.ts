import { env } from './config/env.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`[Server] LAZGI & AVESTO MUSEUM API running on http://localhost:${env.port}`);
  console.log(`[Server] Environment: ${env.nodeEnv}`);
});
