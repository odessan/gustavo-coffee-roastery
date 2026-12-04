import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { isEmail } from '@/api/admin';
import { client } from '../config/db.ts';
import { admins, sessions } from '../models/admin.ts';
import { ensureIndexes } from '../models/index.ts';
import { hashPassword } from '../utils/password.ts';

async function askHidden(question: string) {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const rl = createInterface({ input: process.stdin, output: silent, terminal: true });
  const answer = await rl.question('');
  rl.close();
  process.stdout.write('\n');
  return answer;
}

const email = process.argv[2]?.trim().toLowerCase() ?? '';
try {
  if (!isEmail(email)) {
    console.error('Usage: npm run add-admin -- you@example.com');
    process.exitCode = 1;
  } else {
    const password = process.env.ADMIN_PASSWORD ?? (await askHidden(`Password for ${email}: `));
    if (password.length < 12) {
      console.error('Use a password of at least 12 characters.');
      process.exitCode = 1;
    } else {
      await ensureIndexes();
      await admins.updateOne({ email }, { $set: { email, password: await hashPassword(password) } }, { upsert: true });
      await sessions.deleteMany({ email });
      console.log(`Admin ${email} saved. Any old sign-ins for this email are signed out.`);
    }
  }
} finally {
  await client.close();
}
