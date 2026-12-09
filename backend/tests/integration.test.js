const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const { app } = require('../src/server');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Reservation = require('../src/models/Reservation');
const StockTransaction = require('../src/models/StockTransaction');
const { hashPassword, signToken } = require('../src/utils/authUtils');

test(
  'MongoDB-backed inventory reservation and stock workflows',
  { skip: !process.env.MONGO_URI },
  async () => {
    await mongoose.connect(process.env.MONGO_URI);
    await mongoose.connection.dropDatabase();

    const user = await User.create({
      name: 'Integration Admin',
      email: 'integration-admin@example.test',
      passwordHash: hashPassword('IntegrationPassword123!'),
      role: 'admin',
    });
    const token = signToken({ id: user._id, role: user.role });
    const product = await Product.create({
      name: 'Integration Test Product',
      sku: 'INT-TEST-001',
      category: 'Integration',
      price: 12.5,
      quantity: 10,
      reorderLevel: 2,
    });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    try {
      const unauthorized = await fetch(`${baseUrl}/api/products`);
      assert.equal(unauthorized.status, 401);

      const productsResponse = await fetch(`${baseUrl}/api/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(productsResponse.status, 200);
      const productsBody = await productsResponse.json();
      assert.equal(productsBody.data.length, 1);

      const reservationResponse = await fetch(`${baseUrl}/api/reservations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(product._id),
          quantity: 7,
          reservedFor: 'Integration test order',
        }),
      });
      assert.equal(reservationResponse.status, 201);
      const reservationBody = await reservationResponse.json();
      const reservationId = reservationBody.data._id;

      const blockedStockOut = await fetch(`${baseUrl}/api/stock/out`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ productId: String(product._id), quantity: 4 }),
      });
      assert.equal(blockedStockOut.status, 400);

      const allowedStockOut = await fetch(`${baseUrl}/api/stock/out`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ productId: String(product._id), quantity: 3 }),
      });
      assert.equal(allowedStockOut.status, 200);

      const fulfillment = await fetch(
        `${baseUrl}/api/reservations/${reservationId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(fulfillment.status, 200);

      const duplicateFulfillment = await fetch(
        `${baseUrl}/api/reservations/${reservationId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(duplicateFulfillment.status, 409);

      const finalProduct = await Product.findById(product._id);
      assert.equal(finalProduct.quantity, 0);
      assert.equal(finalProduct.reservedQuantity, 0);

      const finalReservation = await Reservation.findById(reservationId);
      assert.equal(finalReservation.status, 'FULFILLED');

      const transactions = await StockTransaction.find({ product: product._id });
      assert.equal(transactions.length, 2);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  }
);
