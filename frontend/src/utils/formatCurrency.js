export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount || 0)
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(num)
  } catch {
    return `$${num.toFixed(2)}`
  }
}
