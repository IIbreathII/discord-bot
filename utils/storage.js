const fs = require('fs');
const path = require('path');

const WARNS_PATH = path.join(__dirname, '..', 'data', 'warns.json');

/** Read the full warns store from disk. */
function readStore() {
  try {
    return JSON.parse(fs.readFileSync(WARNS_PATH, 'utf8'));
  } catch {
    return {};
  }
}

/** Write the full warns store to disk. */
function writeStore(data) {
  fs.writeFileSync(WARNS_PATH, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Get all warns for a user.
 * @param {string} userId
 * @returns {{ reason: string, date: string, mod: string }[]}
 */
function getWarns(userId) {
  const store = readStore();
  return store[userId] ?? [];
}

/**
 * Add a warn entry for a user.
 * @param {string} userId
 * @param {string} reason
 * @param {string} modTag  - e.g. 'Admin#0001'
 * @returns {number} total warn count after adding
 */
function addWarn(userId, reason, modTag) {
  const store = readStore();
  if (!store[userId]) store[userId] = [];
  store[userId].push({
    reason,
    date: new Date().toISOString(),
    mod: modTag,
  });
  writeStore(store);
  return store[userId].length;
}

/**
 * Clear all warns for a user.
 * @param {string} userId
 */
function clearWarns(userId) {
  const store = readStore();
  delete store[userId];
  writeStore(store);
}

module.exports = { getWarns, addWarn, clearWarns };
