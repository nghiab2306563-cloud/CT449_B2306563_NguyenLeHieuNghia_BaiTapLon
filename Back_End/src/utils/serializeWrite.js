// Shared by catalog and loans. All stock-related writes must use this queue.
// This protects a single Node process, not multiple application instances.
let pending = Promise.resolve();
module.exports = operation => {
  const result = pending.then(() => operation());
  pending = result.catch(() => {});
  return result;
};
