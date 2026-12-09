const Product = require('../models/Product');

/**
 * @desc    Get inventory analytics summary
 * @route   GET /api/reports/analytics
 */
async function getInventoryAnalytics(req, res, next) {
  try {
    const products = await Product.find().lean();

    let totalUnits = 0;
    let totalValue = 0;
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    const categoryStats = {};

    for (const p of products) {
      const qty = p.quantity || 0;
      const val = qty * (p.price || 0);
      totalUnits += qty;
      totalValue += val;

      if (qty <= 0) outOfStockCount += 1;
      else if (qty <= (p.reorderLevel ?? 10)) lowStockCount += 1;
      else inStockCount += 1;

      const cat = p.category || 'Uncategorized';
      if (!categoryStats[cat]) {
        categoryStats[cat] = { category: cat, count: 0, totalUnits: 0, totalValue: 0 };
      }
      categoryStats[cat].count += 1;
      categoryStats[cat].totalUnits += qty;
      categoryStats[cat].totalValue += val;
    }

    const topProductsByValue = [...products]
      .map((p) => ({
        _id: p._id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        quantity: p.quantity,
        price: p.price,
        totalValue: (p.quantity || 0) * (p.price || 0),
      }))
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: products.length,
        totalUnits,
        totalValue,
        stockHealth: {
          inStockCount,
          lowStockCount,
          outOfStockCount,
        },
        categoryBreakdown: Object.values(categoryStats).sort(
          (a, b) => b.totalValue - a.totalValue
        ),
        topProductsByValue,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getInventoryAnalytics };
