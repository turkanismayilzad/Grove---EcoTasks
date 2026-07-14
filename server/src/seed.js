import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import EcoProblem from './models/EcoProblem.js';
import Post from './models/Post.js';
import mongoose from 'mongoose';

// 1x1 transparent PNG used as placeholder proof/report photo
const PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const demoUsers = [
  { username: 'aygun', email: 'aygun@grove.az', password: 'grove123', points: 5400, coins: 2300, bio: 'Bakının yaşıl könüllüsü 🌿', problemsSolved: 4, tasksCompleted: 60 },
  { username: 'elvin', email: 'elvin@grove.az', password: 'grove123', points: 2150, coins: 1200, bio: 'Velosipedçi 🚲', problemsSolved: 2, tasksCompleted: 41 },
  { username: 'nigar', email: 'nigar@grove.az', password: 'grove123', points: 820, coins: 640, bio: 'Sıfır tullantı həvəskarı', problemsSolved: 1, tasksCompleted: 22 },
  { username: 'murad', email: 'murad@grove.az', password: 'grove123', points: 340, coins: 180, bio: '', problemsSolved: 0, tasksCompleted: 9 },
  { username: 'lale', email: 'lale@grove.az', password: 'grove123', points: 90, coins: 40, bio: 'Yeni başlayan 🌱', isPrivate: true, problemsSolved: 0, tasksCompleted: 3 },
];

const problemSeeds = [
  { title: 'Dənizkənarı parkda zibil yığını', description: 'Bulvarda skамейkaların yanında böyük zibil yığını var.', lat: 40.3708, lng: 49.8525, status: 'open' },
  { title: 'Qırılmış kanalizasiya lyuku', description: 'Nəsimi rayonunda təhlükəli açıq lyuk.', lat: 40.3900, lng: 49.8320, status: 'in_progress' },
  { title: 'Quruyan ağaclar', description: 'Fəvvarələr meydanı yaxınlığında sulanmayan ağaclar.', lat: 40.3675, lng: 49.8370, status: 'open' },
  { title: 'Çirklənmiş sahil zolağı', description: 'Bayıl ərazisində dənizə atılmış plastik.', lat: 40.3510, lng: 49.8380, status: 'resolved' },
];

async function run() {
  await connectDB();
  console.log('Clearing collections...');
  await Promise.all([User.deleteMany({}), EcoProblem.deleteMany({}), Post.deleteMany({})]);

  const created = [];
  for (const u of demoUsers) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    created.push(await User.create({ ...u, username: u.username, passwordHash }));
  }
  console.log(`Created ${created.length} users (password: grove123, email: <username>@grove.az)`);

  // simple follow graph
  created[1].following.push(created[0]._id); created[0].followers.push(created[1]._id);
  created[2].following.push(created[0]._id); created[0].followers.push(created[2]._id);
  created[3].following.push(created[1]._id); created[1].followers.push(created[3]._id);
  await Promise.all(created.map((u) => u.save()));

  for (let i = 0; i < problemSeeds.length; i++) {
    const p = problemSeeds[i];
    const reporter = created[i % created.length];
    await EcoProblem.create({
      ...p,
      photo: PLACEHOLDER,
      reporter: reporter._id,
      claimedBy: p.status !== 'open' ? created[0]._id : null,
      resolvedBy: p.status === 'resolved' ? created[0]._id : null,
      resolvePhoto: p.status === 'resolved' ? PLACEHOLDER : '',
    });
  }
  console.log(`Created ${problemSeeds.length} eco problems (around Baku)`);

  await Post.create({ author: created[0]._id, text: 'Bu gün bulvarda 3 kisə zibil yığdıq! 🌿♻️', image: '' });
  await Post.create({ author: created[1]._id, text: 'İşə velosipedlə getdim, +70 xal 🚲', image: '' });
  await Post.create({ author: created[2]._id, text: 'Balkonda reyhan əkdim 🌱', image: '' });
  console.log('Created demo posts');

  await mongoose.connection.close();
  console.log('✅ Seed complete');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
