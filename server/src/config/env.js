import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config(); // fallback to cwd .env

const requiredEnvs = ['JWT_SECRET'];
for (const env of requiredEnvs) {
  if (!process.env[env]) {
    console.warn(`[Warning] Environment variable ${env} is not explicitly set. Using secure fallback for development.`);
    process.env[env] = 'codesync_dev_secret_key_92817382103847291';
  }
}

export const config = {
  port: parseInt(process.env.PORT, 10) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrls: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(s => s.trim()) : ['http://localhost:5173', 'http://172.17.5.180:5173'],
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codesync',
  jwtSecret: process.env.JWT_SECRET || 'codesync_dev_secret_key_92817382103847291',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  judge0: {
    baseUrl: process.env.JUDGE0_BASE_URL || 'https://judge0-ce.p.rapidapi.com',
    apiKey: process.env.JUDGE0_API_KEY || '',
    apiHost: process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com',
    timeoutMs: parseInt(process.env.EXECUTION_TIMEOUT_MS, 10) || 10000,
  }
};
