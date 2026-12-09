const Category = require('../models/Category');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const Supplier = require('../models/Supplier');

/**
 * @desc    Get live inventory dashboard summary
 * @route   GET /api/dashboard/summary
 */
async function getDashboardSummary(req, res, next) {
  try {
    const [products, totalCategories, totalSuppliers, recentTransactions] =
      await Promise.all([
        Product.find().lean(),
        Category.countDocuments(),
        Supplier.countDocuments(),
        StockTransaction.find()
          .populate('product', 'name sku unit')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
      ]);

    const totalProducts = products.length;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalInventoryValue = 0;
    const categoryMap = {};

    for (const p of products) {
      if (p.quantity <= 0) outOfStockCount += 1;
      if (p.quantity <= (p.reorderLevel ?? 10)) lowStockCount += 1;
      totalInventoryValue += (p.price || 0) * (p.quantity || 0);

      const cat = p.category || 'Uncategorized';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    }

    const categoryDistribution = Object.entries(categoryMap)
      .map(([category, count]) => ({
        category,
        count,
        percentage:
          totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        totalSuppliers,
        lowStockCount,
        outOfStockCount,
        totalInventoryValue,
        categoryDistribution,
        recentTransactions,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboardSummary };
