import { MongoClient } from 'mongodb';

export const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/gustavo', { ignoreUndefined: true });
export const db = client.db();
