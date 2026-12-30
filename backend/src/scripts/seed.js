const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcrypt');
const { connectDB, sequelize } = require('../config/database');
const Admin = require('../models/admin.model');
const Category = require('../models/category.model');
const Event = require('../models/event.model');
const { EVENT_CATEGORIES } = require('../constants/event.constants');

const DEFAULT_SUPER_ADMIN = {
  name: process.env.SUPER_ADMIN_NAME || 'Super Admin',
  email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@example.com',
  password: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123',
  role: 'superadmin',
  isActive: true,
};

async function seedSuperAdmin() {
  const existingAdmin = await Admin.unscoped().findOne({
    where: { email: DEFAULT_SUPER_ADMIN.email },
  });

  if (existingAdmin) {
    console.log(
      `Super admin already exists (${existingAdmin.email}, role: ${existingAdmin.role}). Skipping.`
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(DEFAULT_SUPER_ADMIN.password, 10);
  const createdAdmin = await Admin.create({
    ...DEFAULT_SUPER_ADMIN,
    password: hashedPassword,
  });

  console.log('Default super admin created:');
  console.log(`  ID:       ${createdAdmin.id}`);
  console.log(`  Name:     ${createdAdmin.name}`);
  console.log(`  Email:    ${createdAdmin.email}`);
  console.log(`  Password: ${DEFAULT_SUPER_ADMIN.password}`);
  console.log(`  Role:     ${createdAdmin.role}`);
}

async function seedCategories() {
  const createdOrFound = new Map();
  let createdCount = 0;

  for (const name of EVENT_CATEGORIES) {
    const [category, created] = await Category.findOrCreate({
      where: { name, parentId: null },
      defaults: { name, parentId: null, isActive: true },
    });
    createdOrFound.set(name, category.id);
    if (created) {
      createdCount += 1;
      console.log(`Created category: ${name} (id: ${category.id})`);
    }
  }

  const eventsToBackfill = await Event.findAll({
    where: { categoryId: null },
    paranoid: false,
  });

  let backfilledCount = 0;
  for (const event of eventsToBackfill) {
    const matchedId = createdOrFound.get(event.category);
    if (matchedId) {
      await Event.update(
        { categoryId: matchedId },
        { where: { id: event.id }, paranoid: false }
      );
      backfilledCount += 1;
    }
  }

  console.log(
    `Categories ensured: ${EVENT_CATEGORIES.length} (created: ${createdCount}). Events backfilled: ${backfilledCount}.`
  );
}

async function runSeed() {
  try {
    await connectDB();
    await Admin.sync();
    await Category.sync();
    await Event.sync({ alter: true });

    await seedSuperAdmin();
    await seedCategories();
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

runSeed();
