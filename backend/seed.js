import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from './models/index.js';
await mongoose.connect(process.env.MONGO_URI);
const password = await bcrypt.hash('Demo@1234', 10);
for (const role of ['student', 'teacher'])
  await User.updateOne({ email: `${role}@demo.com` }, { name: `Demo ${role}`, role, password }, { upsert: true });
await mongoose.disconnect();
console.log('Demo accounts ready');
