const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_SECRET ||= require('node:crypto').randomBytes(48).toString('base64url');

const { app } = require('../src/server');
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
} = require('../src/utils/authUtils');
const { createRateLimiter } = require('../src/middleware/securityMiddleware');
const { buildGoodsReceiptPlan } = require('../src/utils/goodsReceiptUtils');
const { validateWarehouseTransfer } = require('../src/utils/warehouseTransferValidation');
const { getReservationTransitionError } = require('../src/utils/reservationTransitions');
const { aggregateCustomerOrderItems, getCustomerOrderTransitionError } = require('../src/utils/customerOrderUtils');
const { escapeCsvCell } = require('../src/utils/csvUtils');
const Reservation = require('../src/models/Reservation');
const StockTransfer = require('../src/models/StockTransfer');
const GoodsReceipt = require('../src/models/GoodsReceipt');
const ReturnRecord = require('../src/models/ReturnRecord');
const CustomerOrder = require('../src/models/CustomerOrder');
const AuditLog = require('../src/models/AuditLog');
const { getAllowedOrigins, isOriginAllowed, validateRuntimeConfig } = require('../src/utils/runtimeConfig');
const { validateStockAdjustment, getAvailableQuantity } = require('../src/utils/stockValidation');
const { isValidObjectId } = require('../src/utils/validators');
const { sendDuplicateKeyConflict, sendValidationError } = require('../src/utils/errorResponses');

test('shared ObjectId validator rejects empty and malformed identifiers', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('not-an-object-id'), false);
  assert.equal(isValidObjectId(''), false);
  assert.equal(isValidObjectId(null), false);
});


test('duplicate-key response helper sends a consistent conflict response', () => {
  let statusCode;
  let responseBody;
  const response = {
    status(code) {
      statusCode = code;
      return {
        json(body) {
          responseBody = body;
        },
      };
    },
  };

  assert.equal(
    sendDuplicateKeyConflict(response, { code: 11000 }, 'A record already exists'),
    true
  );
  assert.equal(statusCode, 409);
  assert.deepEqual(responseBody, {
    success: false,
    message: 'A record already exists',
  });
});

test('duplicate-key response helper leaves unrelated errors for middleware', () => {
  const response = {
    status() {
      throw new Error('Unexpected response for a non-duplicate error');
    },
  };

  assert.equal(sendDuplicateKeyConflict(response, new Error('Database unavailable'), 'Conflict'), false);
});


test('validation error helper formats model validation messages consistently', () => {
  let statusCode;
  let responseBody;
  const response = {
    status(code) {
      statusCode = code;
      return {
        json(body) {
          responseBody = body;
        },
      };
    },
  };

  assert.equal(sendValidationError(response, {
    name: 'ValidationError',
    errors: {
      name: { message: 'Name is required' },
      price: { message: 'Price must be positive' },
    },
  }), true);
  assert.equal(statusCode, 400);
  assert.deepEqual(responseBody, {
    success: false,
    message: 'Name is required, Price must be positive',
  });
});

test('validation error helper ignores errors of other types', () => {
  const response = {
    status() {
      throw new Error('Unexpected response for a non-validation error');
    },
  };
  assert.equal(sendValidationError(response, new Error('Database unavailable')), false);
});

test('CSV cells neutralize spreadsheet formulas and preserve CSV quoting', () => {
  assert.equal(escapeCsvCell('=1+1'), "'=1+1");
  assert.equal(escapeCsvCell('  @SUM(A1)'), "'  @SUM(A1)");
  assert.equal(escapeCsvCell('+cmd|\'/C calc\'!A0'), "'+cmd|\'/C calc\'!A0");
  assert.equal(escapeCsvCell('Widget, \"Pro\"'), '"Widget, ""Pro"""');
  assert.equal(escapeCsvCell(12.5), '12.5');
});

test('customer order items aggregate duplicate product quantities safely', () => {
  const items = aggregateCustomerOrderItems([
    { product: 'product-1', quantity: 2 },
    { product: 'product-1', quantity: 3 },
    { product: 'product-2', quantity: 1 },
  ]);
  assert.equal(items.length, 2);
  assert.equal(items[0].quantity, 5);
});

test('customer order transition helper rejects missing and non-pending orders', () => {
  assert.equal(getCustomerOrderTransitionError(null).statusCode, 404);
  assert.equal(
    getCustomerOrderTransitionError({ status: 'FULFILLED' }).statusCode,
    409
  );
  assert.equal(getCustomerOrderTransitionError({ status: 'PENDING' }), null);
});

test('operational MongoDB models declare indexes for common list and lookup queries', () => {
  const hasIndex = (schema, expected) =>
    schema.indexes().some(([keys]) => JSON.stringify(keys) === JSON.stringify(expected));

  assert.equal(hasIndex(Reservation.schema, { status: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(Reservation.schema, { product: 1, status: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(StockTransfer.schema, { status: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(GoodsReceipt.schema, { purchaseOrder: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(ReturnRecord.schema, { product: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(CustomerOrder.schema, { status: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(AuditLog.schema, { action: 1, createdAt: -1 }), true);
  assert.equal(hasIndex(AuditLog.schema, { entityType: 1, entityId: 1, createdAt: -1 }), true);
});

test('runtime configuration parses and enforces allowed origins', () => {
  const origins = getAllowedOrigins('https://app.example.com, https://admin.example.com ');
  assert.deepEqual(origins, ['https://app.example.com', 'https://admin.example.com']);
  assert.equal(isOriginAllowed('https://app.example.com', origins, 'production'), true);
  assert.equal(isOriginAllowed('https://attacker.example', origins, 'production'), false);
  assert.equal(isOriginAllowed(undefined, origins, 'production'), true);
  assert.equal(isOriginAllowed('http://localhost:5173', [], 'development'), true);
});

test('production runtime requires database, JWT, and CORS configuration', () => {
  assert.throws(
    () => validateRuntimeConfig({ NODE_ENV: 'production' }),
    /MONGO_URI, JWT_SECRET, CORS_ORIGIN/
  );
  assert.throws(
    () => validateRuntimeConfig({
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://localhost/ims',
      JWT_SECRET: 'short',
      CORS_ORIGIN: 'https://app.example.com',
    }),
    /at least 32 characters/
  );
  assert.equal(validateRuntimeConfig({
    NODE_ENV: 'production',
    MONGO_URI: 'mongodb://localhost/ims',
    JWT_SECRET: 'a'.repeat(32),
    CORS_ORIGIN: 'https://app.example.com',
  }), true);
});

test('reservation transitions distinguish missing and already-processed reservations', () => {
  assert.equal(getReservationTransitionError(null, 'released').statusCode, 404);
  assert.equal(
    getReservationTransitionError({ status: 'FULFILLED' }, 'released').statusCode,
    409
  );
  assert.equal(getReservationTransitionError({ status: 'ACTIVE' }, 'released'), null);
});

test('warehouse transfers require the assigned source warehouse', () => {
  const result = validateWarehouseTransfer({
    quantity: 10,
    productQuantity: 10,
    fromWarehouseId: '507f1f77bcf86cd799439011',
    toWarehouseId: '507f1f77bcf86cd799439012',
    productWarehouseId: '507f1f77bcf86cd799439013',
  });
  assert.match(result, /does not match/);
});

test('warehouse transfers require the full product quantity for single-warehouse records', () => {
  const result = validateWarehouseTransfer({
    quantity: 4,
    productQuantity: 10,
    fromWarehouseId: '507f1f77bcf86cd799439011',
    toWarehouseId: '507f1f77bcf86cd799439012',
    productWarehouseId: '507f1f77bcf86cd799439011',
  });
  assert.match(result, /full available quantity/);
});

test('valid full warehouse transfers pass validation', () => {
  assert.equal(validateWarehouseTransfer({
    quantity: 10,
    productQuantity: 10,
    fromWarehouseId: '507f1f77bcf86cd799439011',
    toWarehouseId: '507f1f77bcf86cd799439012',
    productWarehouseId: '507f1f77bcf86cd799439011',
  }), null);
});

test('custom-location transfers can remain partial without warehouse reassignment', () => {
  assert.equal(validateWarehouseTransfer({
    quantity: 3,
    productQuantity: 10,
    fromWarehouseId: null,
    toWarehouseId: null,
    productWarehouseId: null,
  }), null);
});

test('available stock excludes quantities reserved for orders', () => {
  assert.equal(getAvailableQuantity(12, 5), 7);
  assert.equal(getAvailableQuantity(5, 5), 0);
  assert.equal(getAvailableQuantity(3, 5), 0);
});

test('stock adjustment cannot reduce inventory below reserved quantity', () => {
  assert.match(validateStockAdjustment(4, 5), /cannot be less than reserved stock/);
});

test('stock adjustment accepts quantities at or above reserved quantity', () => {
  assert.equal(validateStockAdjustment(5, 5), null);
  assert.equal(validateStockAdjustment(8, 5), null);
});

test('stock adjustment rejects negative and non-finite quantities', () => {
  assert.match(validateStockAdjustment(-1, 0), /0 or greater/);
  assert.match(validateStockAdjustment(Number.NaN, 0), /0 or greater/);
});

test('goods receipt planning rejects products outside the purchase order', () => {
  const orderItems = [{ product: '507f1f77bcf86cd799439011', quantity: 10, receivedQuantity: 0 }];
  const result = buildGoodsReceiptPlan(orderItems, [
    { product: '507f1f77bcf86cd799439012', receivedQuantity: 2 },
  ]);
  assert.match(result.error, /not part of this purchase order/);
});

test('goods receipt planning rejects quantities above the remaining order quantity', () => {
  const orderItems = [{ product: '507f1f77bcf86cd799439011', quantity: 10, receivedQuantity: 4 }];
  const result = buildGoodsReceiptPlan(orderItems, [
    { product: '507f1f77bcf86cd799439011', receivedQuantity: 7 },
  ]);
  assert.match(result.error, /exceeds the remaining quantity/);
});

test('goods receipt planning allocates partial quantities and ignores unrequested products', () => {
  const orderItems = [
    { product: '507f1f77bcf86cd799439011', quantity: 10, receivedQuantity: 2 },
    { product: '507f1f77bcf86cd799439012', quantity: 5, receivedQuantity: 0 },
  ];
  const result = buildGoodsReceiptPlan(orderItems, [
    { product: '507f1f77bcf86cd799439011', receivedQuantity: 3 },
  ]);
  assert.equal(result.error, undefined);
  assert.equal(result.plan.length, 1);
  assert.equal(result.plan[0].quantity, 3);
});

test('goods receipt planning receives all remaining quantities when no item list is supplied', () => {
  const orderItems = [
    { product: '507f1f77bcf86cd799439011', quantity: 10, receivedQuantity: 2 },
    { product: '507f1f77bcf86cd799439012', quantity: 5, receivedQuantity: 5 },
  ];
  const result = buildGoodsReceiptPlan(orderItems, undefined);
  assert.equal(result.error, undefined);
  assert.equal(result.plan.length, 1);
  assert.equal(result.plan[0].quantity, 8);
});

test('authUtils hashes and verifies passwords correctly', () => {
  const password = `Test-${require('node:crypto').randomBytes(24).toString('hex')}`;
  const hash = hashPassword(password);
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword(password, hash), true);
  assert.equal(verifyPassword('incorrect-password', hash), false);
});

test('authUtils requires an explicit JWT secret in every environment', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousJwtSecret = process.env.JWT_SECRET;
  try {
    process.env.NODE_ENV = 'test';
    delete process.env.JWT_SECRET;
    assert.throws(() => signToken({ id: 'user123' }), /JWT_SECRET environment variable must be configured/);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  }
});

test('authUtils signs and verifies JWT-style tokens', () => {
  const token = signToken({ id: 'user123', role: 'admin' });
  const decoded = verifyToken(token);
  assert.equal(decoded.id, 'user123');
  assert.equal(decoded.role, 'admin');
  assert.equal(verifyToken(`${token}tampered`), null);
  assert.equal(verifyToken('a.b.c'), null);
  assert.equal(verifyToken('eyJhbGciOiJIUzI1NiJ9.bm90LWpzb24.signature'), null);
});

test('createRateLimiter bounds tracked client entries', () => {
  const limiter = createRateLimiter({
    windowMs: 60000,
    max: 10,
    maxTrackedIps: 2,
  });
  const makeResponse = () => {
    let statusCode = 200;
    let body;
    const headers = {};
    return {
      status(code) {
        statusCode = code;
        return this;
      },
      setHeader(name, value) {
        headers[name] = value;
      },
      json(value) {
        body = value;
        return this;
      },
      get statusCode() { return statusCode; },
      get body() { return body; },
      headers,
    };
  };
  let nextCount = 0;
  const next = () => { nextCount += 1; };

  limiter({ ip: '10.0.0.1' }, makeResponse(), next);
  limiter({ ip: '10.0.0.2' }, makeResponse(), next);
  const blocked = makeResponse();
  limiter({ ip: '10.0.0.3' }, blocked, next);

  assert.equal(nextCount, 2);
  assert.equal(blocked.statusCode, 503);
  assert.equal(blocked.headers['Retry-After'], '60');
});

test('createRateLimiter blocks requests after max threshold', () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
  const req = { ip: '127.0.0.1' };
  let statusCode = 200;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };
  let nextCount = 0;
  const next = () => {
    nextCount += 1;
  };

  limiter(req, res, next);
  limiter(req, res, next);
  limiter(req, res, next);

  assert.equal(nextCount, 2);
  assert.equal(statusCode, 429);
});

test('Express app health, 404, validation, and auth protection', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, 'ok');

    const readinessRes = await fetch(`${baseUrl}/api/ready`);
    assert.equal(readinessRes.status, 503);
    const readinessBody = await readinessRes.json();
    assert.equal(readinessBody.status, 'not_ready');

    const malformedJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(malformedJsonRes.status, 400);

    const oversizedBodyRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload: 'x'.repeat(1024 * 1024 + 1) }),
    });
    assert.equal(oversizedBodyRes.status, 413);

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404);

    const protectedEndpoints = [
      '/api/products',
      '/api/categories',
      '/api/stock/transactions',
      '/api/purchase-orders',
      '/api/reports/analytics',
      '/api/notifications',
      '/api/audit-logs',
      '/api/returns',
      '/api/reservations',
      '/api/stock-transfers',
      '/api/warehouses',
      '/api/suppliers',
      '/api/customer-orders',
      '/api/dashboard/summary',
    ];

    for (const endpoint of protectedEndpoints) {
      const response = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(response.status, 401, `${endpoint} should require authentication`);
    }

    const unauthDeleteRes = await fetch(`${baseUrl}/api/products/123`, {
      method: 'DELETE',
    });
    assert.equal(unauthDeleteRes.status, 401);

    const unauthMeRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthMeRes.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
