const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_SECRET ||= require('node:crypto').randomBytes(48).toString('base64url');

const mongoose = require('mongoose');
const { app } = require('../src/server');

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('health endpoint reports that the API process is responding', async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    message: 'Inventory Management System API is running',
  });
});

test('readiness endpoint reports database state with a matching HTTP status', async () => {
  const databaseConnected = mongoose.connection.readyState === 1;
  const response = await fetch(`${baseUrl}/api/ready`);

  assert.equal(response.status, databaseConnected ? 200 : 503);
  assert.deepEqual(await response.json(), {
    status: databaseConnected ? 'ready' : 'not_ready',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});
