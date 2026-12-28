import readline from 'readline';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { ROLES } from '../src/utils/constants.js';

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    })
  );
}

async function run() {
  await connectDB();

  const name = process.env.ADMIN_NAME || (await ask('Admin full name: '));
  const email = (process.env.ADMIN_EMAIL || (await ask('Admin email: '))).toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (await ask('Admin password (min 8 chars): '));
  const phone = process.env.ADMIN_PHONE || (await ask('Phone (optional): '));

  if (!name || !email || !password || password.length < 8) {
    console.error('Error: Valid name, email, and password (at least 8 characters) are required.');
    process.exit(1);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.error(`Error: Account with email ${email} already exists (role: ${existing.role}).`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));
  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.ADMIN,
    phone,
    department: 'Municipal Administration',
    isActive: true,
  });

  console.log(`Administrator account created successfully: ${admin.email} (ID: ${admin._id})`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Failed to create admin account:', err.message);
  process.exit(1);
});
