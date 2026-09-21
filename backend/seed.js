import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

import Category from './models/Category.js';
import FilterGroup from './models/FilterGroup.js';
import FilterOption from './models/FilterOption.js';
import Book from './models/Book.js';
import BookFilterMapping from './models/BookFilterMapping.js';
import User from './models/User.js';

// Setup DNS for Windows SRV resolutions
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

async function seedDatabase() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI is not defined in .env');
    }

    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(mongoUri);
    console.log('MongoDB connection established successfully.');

    // Read dummyData.json
    const dummyDataPath = path.join(__dirname, 'dummyData.json');
    const rawData = fs.readFileSync(dummyDataPath, 'utf8');
    const dummyData = JSON.parse(rawData);

    // 1. Clear existing relational collections
    console.log('\n--- Cleaning up existing data ---');
    await BookFilterMapping.deleteMany({});
    await Book.deleteMany({});
    await FilterOption.deleteMany({});
    await FilterGroup.deleteMany({});
    await Category.deleteMany({});
    console.log('Cleaned up Categories, FilterGroups, FilterOptions, Books, and Mappings.');

    // 2. Seed Categories (Step 1)
    console.log('\n[1/5] Seeding Categories...');
    const createdCategories = await Category.insertMany(dummyData.categories);
    console.log(`Created ${createdCategories.length} categories.`);

    // 3. Seed Filter Groups (Step 2)
    console.log('\n[2/5] Seeding Filter Groups...');
    const createdGroups = await FilterGroup.insertMany(dummyData.filter_groups);
    console.log(`Created ${createdGroups.length} filter groups.`);

    // 4. Seed Filter Options (Step 3)
    console.log('\n[3/5] Seeding Filter Options...');
    const createdOptions = await FilterOption.insertMany(dummyData.filter_options);
    console.log(`Created ${createdOptions.length} filter options.`);

    // 5. Seed Books (Step 4)
    console.log('\n[4/5] Seeding Books...');
    const createdBooks = await Book.insertMany(dummyData.books);
    console.log(`Created ${createdBooks.length} books.`);

    // 6. Seed Book Filter Mappings (Step 5)
    console.log('\n[5/5] Seeding Book Filter Mappings...');
    const createdMappings = await BookFilterMapping.insertMany(dummyData.book_filters_mapping);
    console.log(`Created ${createdMappings.length} book filter mappings.`);

    // 7. Seed Admin & Demo Users
    console.log('\n[+] Verifying Demo & Admin Users...');
    const demoUser = await User.findOne({ email: 'aarav.sharma@example.com' });
    if (!demoUser) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('BookPass@123', salt);
      await User.create({
        firstName: 'Aarav',
        lastName: 'Sharma',
        email: 'aarav.sharma@example.com',
        phone: '+91 98765 43210',
        password: hashedPassword,
        role: 'user'
      });
      console.log('Created Demo User: aarav.sharma@example.com (Password: BookPass@123)');
    }

    const adminUser = await User.findOne({ email: 'admin@findbooks.com' });
    if (!adminUser) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Admin@123', salt);
      await User.create({
        firstName: 'System',
        lastName: 'Admin',
        name: 'System Admin',
        email: 'admin@findbooks.com',
        phone: '+91 99999 88888',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Created Admin User: admin@findbooks.com (Password: Admin@123)');
    }

    console.log('\n========================================');
    console.log('All dummy data successfully verified & seeded!');
    console.log('========================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed with error:', error);
    process.exit(1);
  }
}

seedDatabase();
