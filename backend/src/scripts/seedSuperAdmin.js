const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcrypt');
const { connectDB, sequelize } = require('../config/database');
const Admin = require('../models/admin.model');

const DEFAULT_SUPER_ADMIN = {
  name: process.env.SUPER_ADMIN_NAME || 'Super Admin',
  email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@example.com',
  password: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123',
  role: 'superadmin',
  isActive: true,
};

async function seedSuperAdmin() {
  try {
    await connectDB();
    await Admin.sync();

    const existingAdmin = await Admin.unscoped().findOne({
      where: { email: DEFAULT_SUPER_ADMIN.email },
    });

    if (existingAdmin) {
      console.log(
        `Super admin already exists (${existingAdmin.email}, role: ${existingAdmin.role}). Skipping creation.`
      );
      return;
    }

    const hashedPassword = await bcrypt.hash(DEFAULT_SUPER_ADMIN.password, 10);

    const createdAdmin = await Admin.create({
      ...DEFAULT_SUPER_ADMIN,
      password: hashedPassword,
    });

    console.log('Default super admin created successfully:');
    console.log(`  ID:       ${createdAdmin.id}`);
    console.log(`  Name:     ${createdAdmin.name}`);
    console.log(`  Email:    ${createdAdmin.email}`);
    console.log(`  Password: ${DEFAULT_SUPER_ADMIN.password}`);
    console.log(`  Role:     ${createdAdmin.role}`);
    console.log('Please change this default password before deploying to production.');
  } catch (error) {
    console.error('Failed to seed super admin:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seedSuperAdmin();
