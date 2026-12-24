import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB Atlas using Mongoose.
 */
export async function connectDB() {
  if (!env.MONGODB_URI) {
    console.warn('[DB] MONGODB_URI is not set. Skipping database connection.');
    return;
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      dbName: 'noteflow',
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[DB] Connection error: ${error.message}`);
    process.exit(1);
  }
}
