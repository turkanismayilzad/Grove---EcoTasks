import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/grove';
  mongoose.set('strictQuery', true);

  let attempts = 0;
  const maxAttempts = 10;
  while (attempts < maxAttempts) {
    try {
      await mongoose.connect(uri);
      console.log(`🌿 MongoDB connected: ${uri.replace(/\/\/.*@/, '//***@')}`);
      return mongoose.connection;
    } catch (err) {
      attempts += 1;
      console.warn(`MongoDB connection failed (attempt ${attempts}/${maxAttempts}): ${err.message}`);
      if (attempts >= maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}
