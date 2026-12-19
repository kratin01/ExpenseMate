import mongoose from 'mongoose';

let connection;
export default async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  connection ??= mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
  }).finally(() => { connection = undefined; });
  await connection;
}
