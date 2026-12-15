import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careerbridge_ai');
    console.log('[Create Admin] Connected to MongoDB');

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@careerbridge.ai';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const adminName = process.env.ADMIN_NAME || 'Placement Officer Admin';

    let admin = await User.findOne({ email: adminEmail });

    if (admin) {
      console.log(`[Create Admin] Admin already exists with email: ${adminEmail}`);
      admin.role = 'admin';
      admin.password = adminPassword;
      admin.isActive = true;
      admin.isVerified = true;
      await admin.save();
      console.log(`[Create Admin] Password and role updated for: ${adminEmail}`);
    } else {
      admin = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isActive: true,
        isVerified: true,
      });
      console.log(`[Create Admin] Admin created successfully!`);
    }

    console.log('--------------------------------------------');
    console.log('Admin Credentials:');
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log(`Role:     admin`);
    console.log('--------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('[Create Admin] Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();
