import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB() {
  try {
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[Database] MongoDB connected successfully to: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error(`[Database Error] Could not connect to MongoDB at ${config.mongoUri}`);
    console.error(`[Database Note] Ensure MongoDB is running locally (e.g. 'mongod' or MongoDB Service) or provide a cloud connection string via MONGODB_URI in server/.env (e.g. MongoDB Atlas: mongodb+srv://<user>:<password>@cluster.mongodb.net/codesync).`);
    console.warn(`[Database Note] Running in resilient mode. API will boot, but database-dependent operations will fail until MongoDB is active.`);
    return null;
  }
}

