import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    if (error.message.includes('ECONNREFUSED') && env.mongoUri.includes('127.0.0.1')) {
      console.error(
        '\nHint: No local MongoDB server is running on 127.0.0.1:27017.\n' +
          '  Option 1 (Recommended): Use a free MongoDB Atlas URI in backend/.env -> MONGO_URI=mongodb+srv://...\n' +
          '  Option 2: Install & start MongoDB Community Server locally on port 27017.\n'
      );
    }
    throw error;
  }
}
