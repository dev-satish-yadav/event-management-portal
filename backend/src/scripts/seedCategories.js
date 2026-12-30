const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { connectDB, sequelize } = require('../config/database');
const Category = require('../models/category.model');
const Event = require('../models/event.model');
const { EVENT_CATEGORIES } = require('../constants/event.constants');

async function seedCategories() {
  try {
    await connectDB();
    await Category.sync();
    await Event.sync({ alter: true });

    const createdOrFound = new Map();

    for (const name of EVENT_CATEGORIES) {
      const [category, created] = await Category.findOrCreate({
        where: { name, parentId: null },
        defaults: { name, parentId: null, isActive: true },
      });
      createdOrFound.set(name, category.id);
      if (created) {
        console.log(`Created category: ${name} (id: ${category.id})`);
      }
    }

    // Backfill categoryId on existing events missing it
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
      `Category seed complete. Root categories ensured: ${EVENT_CATEGORIES.length}. Events backfilled: ${backfilledCount}.`
    );
  } catch (error) {
    console.error('Failed to seed categories:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seedCategories();
