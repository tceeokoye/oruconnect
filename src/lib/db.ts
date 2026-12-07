import mongoose from "mongoose";
import { resolveMongoUri } from "@/lib/mongodb-uri";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = global as unknown as {
  mongoose?: MongooseCache;
};

if (!globalForMongoose.mongoose) {
  globalForMongoose.mongoose = {
    conn: null,
    promise: null,
  };
}

const cached = globalForMongoose.mongoose;

async function connectToDB() {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    // Throw only at runtime, never at module evaluation!
    throw new Error("Please define MONGODB_URI in .env");
  }

  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(resolveMongoUri(MONGODB_URI));
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export default connectToDB;
