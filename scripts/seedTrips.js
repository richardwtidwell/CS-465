#!/usr/bin/env node
require('dotenv').config();

const mongoose = require('../app_api/models/db');
const Trip = require('../app_api/models/travlr');

function parseArgs(argv) {
  const options = { count: 5000, force: false };
  for (const arg of argv) {
    if (arg.startsWith('--count=')) {
      const value = parseInt(arg.split('=')[1], 10);
      if (Number.isInteger(value) && value > 0) {
        options.count = value;
      }
    }
    if (arg === '--force') {
      options.force = true;
    }
  }
  return options;
}

const TAGS = ['reef', 'ski', 'desert', 'luxury', 'family', 'adventure', 'wellness', 'cruise', 'budget', 'solo'];

function randomChoice(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function buildTrip(index) {
  const year = 2025 + Math.floor(index / 365);
  const dayOfYear = index % 365;
  const startDate = new Date(Date.UTC(year, 0, 1));
  startDate.setUTCDate(startDate.getUTCDate() + dayOfYear);

  const price = 500 + Math.floor(Math.random() * 3500);
  const capacity = 10 + Math.floor(Math.random() * 40);
  const booked = Math.floor(Math.random() * capacity);
  const tags = new Set();
  tags.add(randomChoice(TAGS));
  tags.add(randomChoice(TAGS));

  const code = `AUTO${year}${String(index).padStart(4, '0')}`;
  const name = `${randomChoice(['Aurora', 'Borealis', 'Cascade', 'Drift', 'Echo', 'Foxtrot', 'Glacier', 'Harbor'])} ${randomChoice(['Odyssey', 'Escape', 'Voyage', 'Retreat'])}`;

  return {
    code,
    name,
    length: `${3 + Math.floor(Math.random() * 7)} nights / ${4 + Math.floor(Math.random() * 7)} days`,
    startDate,
    start: startDate,
    resort: `${randomChoice(['Emerald Bay', 'Azure Point', 'Coral Sands', 'Summit Lodge'])}, ${Math.floor(Math.random() * 3) + 3} stars`,
    price,
    capacity,
    booked,
    image: `${randomChoice(['reef', 'mountain', 'desert', 'city'])}${Math.floor(Math.random() * 5) + 1}.jpg`,
    description: `${name} getaway with curated experiences and flexible itineraries for modern travelers.`,
    tags: Array.from(tags)
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const existing = await Trip.countDocuments();
  if (existing > 0 && !options.force) {
    console.log(JSON.stringify({ inserted: 0, skipped: true, existing }));
    await mongoose.connection.close();
    return;
  }

  if (options.force) {
    await Trip.deleteMany({});
  }

  const docs = [];
  for (let i = 0; i < options.count; i += 1) {
    docs.push(buildTrip(i));
  }
  await Trip.insertMany(docs, { ordered: false });
  console.log(JSON.stringify({ inserted: docs.length, skipped: false }));
  await mongoose.connection.close();
}

main().catch(async (err) => {
  console.error(JSON.stringify({ error: err.message }));
  await mongoose.connection.close();
  process.exit(1);
});
