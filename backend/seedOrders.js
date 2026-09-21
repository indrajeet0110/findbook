import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import User from './models/User.js';
import Book from './models/Book.js';
import Address from './models/Address.js';
import Order from './models/Order.js';
import OrderItem from './models/OrderItem.js';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

async function seedOrders() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) throw new Error('MONGO_URI is missing');

    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(mongoUri);
    console.log('Connected.');

    const user = await User.findOne({ email: 'aarav.sharma@example.com' });
    if (!user) {
      console.log('User aarav.sharma@example.com not found. Run seed.js first.');
      process.exit(1);
    }

    const books = await Book.find().limit(5);
    if (books.length === 0) {
      console.log('No books found. Run seed.js first.');
      process.exit(1);
    }

    // Ensure Address exists
    let address = await Address.findOne({ user_id: user._id });
    if (!address) {
      address = await Address.create({
        user_id: user._id,
        pincode: '201301',
        state: 'Uttar Pradesh',
        city: 'Noida',
        address: 'Flat 402, Lotus Greens Tower C, Sector 78',
        type: 'HOME',
        is_default: true
      });
      console.log('Created Address for user:', address._id);
    }

    // Clean old demo orders
    await OrderItem.deleteMany({});
    await Order.deleteMany({});

    // Create 3 active orders and 2 delivered orders
    const orderData = [
      {
        order_number: 'ORD-94821',
        buyer_id: user._id,
        delivery_address_id: address._id,
        total_amount: 450,
        payment_method: 'COD',
        payment_status: 'PENDING',
        order_status: 'DISPATCHED',
        delivery_agent_name: 'Vikram Singh',
        delivery_agent_phone: '+91 98765 43210'
      },
      {
        order_number: 'ORD-94825',
        buyer_id: user._id,
        delivery_address_id: address._id,
        total_amount: 320,
        payment_method: 'UPI',
        payment_status: 'PAID',
        order_status: 'OUT_FOR_DELIVERY',
        delivery_agent_name: 'Vikram Singh',
        delivery_agent_phone: '+91 98765 43210'
      },
      {
        order_number: 'ORD-94830',
        buyer_id: user._id,
        delivery_address_id: address._id,
        total_amount: 580,
        payment_method: 'COD',
        payment_status: 'PENDING',
        order_status: 'CONFIRMED',
        delivery_agent_name: 'Vikram Singh',
        delivery_agent_phone: '+91 98765 43210'
      },
      {
        order_number: 'ORD-91044',
        buyer_id: user._id,
        delivery_address_id: address._id,
        total_amount: 380,
        payment_method: 'COD',
        payment_status: 'PAID',
        order_status: 'DELIVERED',
        delivery_agent_name: 'Vikram Singh',
        delivery_agent_phone: '+91 98765 43210'
      },
      {
        order_number: 'ORD-91021',
        buyer_id: user._id,
        delivery_address_id: address._id,
        total_amount: 540,
        payment_method: 'UPI',
        payment_status: 'PAID',
        order_status: 'DELIVERED',
        delivery_agent_name: 'Vikram Singh',
        delivery_agent_phone: '+91 98765 43210'
      }
    ];

    for (let i = 0; i < orderData.length; i++) {
      const createdOrder = await Order.create(orderData[i]);
      const bookToAssign = books[i % books.length];
      await OrderItem.create({
        order_id: createdOrder._id,
        book_id: bookToAssign._id,
        price_at_purchase: createdOrder.total_amount
      });
      console.log(`Created MongoDB Order: ${createdOrder.order_number} [${createdOrder.order_status}]`);
    }

    console.log('\nAll sample orders successfully seeded into MongoDB Atlas!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error seeding orders:', err);
    process.exit(1);
  }
}

seedOrders();
