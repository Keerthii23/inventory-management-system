function escapeCsvCell(value) {
  const original = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(original)
    ? `'${original}`
    : original;

  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

module.exports = { escapeCsvCell };
