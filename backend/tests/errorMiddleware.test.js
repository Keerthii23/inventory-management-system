const test = require('node:test');
const assert = require('node:assert/strict');

const { errorHandler } = require('../src/middleware/errorMiddleware');

function invokeErrorHandler(error, { nodeEnv, initialStatus = 200 } = {}) {
  const originalNodeEnv = process.env.NODE_ENV;
  if (nodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = nodeEnv;

  let statusCode = initialStatus;
  let body;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  try {
    errorHandler(error, {}, response, () => {});
    return { statusCode, body };
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
}

test('production responses hide internal details for server errors', () => {
  const result = invokeErrorHandler(
    new Error('MongoDB connection string and host leaked'),
    { nodeEnv: 'production' }
  );

  assert.equal(result.statusCode, 500);
  assert.deepEqual(result.body, { message: 'Internal server error' });
});

test('production responses preserve safe client error messages', () => {
  const result = invokeErrorHandler(
    Object.assign(new Error('Invalid product quantity'), { status: 400 }),
    { nodeEnv: 'production' }
  );

  assert.equal(result.statusCode, 400);
  assert.deepEqual(result.body, { message: 'Invalid product quantity' });
});

test('development responses retain error details and stack traces', () => {
  const error = new Error('Database unavailable');
  const result = invokeErrorHandler(error, { nodeEnv: 'development' });

  assert.equal(result.statusCode, 500);
  assert.equal(result.body.message, 'Database unavailable');
  assert.equal(result.body.stack, error.stack);
});
