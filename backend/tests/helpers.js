// Tests run against an in-memory MongoDB — never the real Atlas database.
process.env.JWT_SECRET = 'test-secret';
process.env.MONGODB_URI = 'unused-in-tests';
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');

let mongod;
async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('docspace_test'));
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}
async function stopDb() {
  await mongoose.disconnect();
  await mongod.stop();
}
async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}
async function register(name, email = `${name.toLowerCase()}@example.com`, password = 'Password123') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return { token: res.body.token, user: res.body.user, email, res };
}
const authed = (method, url, token) => request(app)[method](url).set('Authorization', `Bearer ${token}`);

module.exports = { app, request, startDb, stopDb, clearDb, register, authed };
