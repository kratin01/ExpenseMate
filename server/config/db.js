import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const options = {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4 // Force IPv4
    };

    const conn = await mongoose.connect(process.env.MONGODB_URI, options);
    console.log(` MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(' MongoDB connection error:', err.message);

    // Show stack trace in development
    if (process.env.NODE_ENV !== 'production') {
      console.error(err);
      process.exit(1);
    }

    return null; // fail gracefully in production
  }
};

export default connectDB;
