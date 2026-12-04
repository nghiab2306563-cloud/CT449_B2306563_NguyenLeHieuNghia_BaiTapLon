function authSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET phai co it nhat 32 byte.');
  return secret;
}
module.exports = { authSecret };
