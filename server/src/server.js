import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

async function startServer() {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`[Server] NoteGenius API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

startServer();
