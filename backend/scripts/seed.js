// CONCEPT: Promises vs callbacks
// Loads sample links from seed/links.json into MongoDB:  npm run seed
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const Link = require('../src/models/Link');

// 1) Callback style: how Node APIs originally worked.
//      fs.readFile(file, 'utf8', (err, data) => {
//        if (err) return handle(err);
//        fs.readFile(otherFile, 'utf8', (err2, data2) => {   // nesting grows with every step
//          ...                                               // = "callback hell"
//        });
//      });

// 2) Wrapping a callback API in a Promise by hand.
//    resolve(value) -> the Promise is fulfilled -> `await` returns value
//    reject(error)  -> the Promise is rejected  -> `await` throws, caught by try/catch
function readFileAsPromise(file) {
  return new Promise((resolve, reject) => {
    fs.readFile(file, 'utf8', (err, data) => (err ? reject(err) : resolve(data)));
  });
}

// 3) Node also ships Promise versions of fs, which do the same thing:
//      const data = await require('fs/promises').readFile(file, 'utf8');

async function main() {
  await mongoose.connect(env.MONGO_URI);

  const raw = await readFileAsPromise(path.join(__dirname, '../seed/links.json'));
  const items = JSON.parse(raw);

  await Link.deleteMany({});
  await Link.insertMany(items);
  console.log(`Seeded ${items.length} links`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
