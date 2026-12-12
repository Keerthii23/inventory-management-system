const test = require('node:test');
const assert = require('node:assert/strict');

const { escapeRegex, isValidEmail } = require('../src/utils/validators');

test('escapeRegex escapes every regular-expression metacharacter', () => {
  const input = 'item.+(blue)[large]?^$|{value}\\\\';
  const escaped = escapeRegex(input);

  assert.equal(escaped, 'item\\.\\+\\(blue\\)\\[large\\]\\?\\^\\$\\|\\{value\\}\\\\\\\\');
});

test('escaped search text matches literal characters instead of regex patterns', () => {
  const searchText = 'A+B (Premium)';
  const matcher = new RegExp(escapeRegex(searchText), 'i');

  assert.equal(matcher.test('Product A+B (Premium) Edition'), true);
  assert.equal(matcher.test('Product AAAB Premium Edition'), false);
});

test('isValidEmail accepts a conventional email address', () => {
  assert.equal(isValidEmail('user@example.com'), true);
});

test('isValidEmail accepts surrounding whitespace after trimming', () => {
  assert.equal(isValidEmail('  user@example.com  '), true);
});

test('isValidEmail rejects an address without a local part', () => {
  assert.equal(isValidEmail('@example.com'), false);
});

test('isValidEmail rejects an address without a domain', () => {
  assert.equal(isValidEmail('user@'), false);
});

test('isValidEmail rejects whitespace inside an address', () => {
  assert.equal(isValidEmail('user name@example.com'), false);
});

test('isValidEmail rejects empty and non-email values', () => {
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(null), false);
});
