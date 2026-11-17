import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD, PORT = 3000 } = process.env;

if (!MONGODB_URI || !JWT_SECRET || !ADMIN_PASSWORD) {
  console.error('Missing MONGODB_URI, JWT_SECRET or ADMIN_PASSWORD. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);
createApp().listen(PORT, () => console.log(`Listening on port ${PORT}`));
