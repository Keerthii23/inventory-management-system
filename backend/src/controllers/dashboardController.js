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
    const [inventoryResults, totalCategories, totalSuppliers, recentTransactions] =
      await Promise.all([
        Product.aggregate([
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    lowStockCount: {
                      $sum: {
                        $cond: [
                          { $lte: ['$quantity', { $ifNull: ['$reorderLevel', 10] }] },
                          1,
                          0,
                        ],
                      },
                    },
                    outOfStockCount: {
                      $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] },
                    },
                    totalInventoryValue: {
                      $sum: {
                        $multiply: [
                          { $ifNull: ['$price', 0] },
                          { $ifNull: ['$quantity', 0] },
                        ],
                      },
                    },
                  },
                },
              ],
              categories: [
                {
                  $group: {
                    _id: { $ifNull: ['$category', 'Uncategorized'] },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { count: -1, _id: 1 } },
                { $limit: 5 },
              ],
            },
          },
        ]),
        Category.countDocuments(),
        Supplier.countDocuments(),
        StockTransaction.find()
          .populate('product', 'name sku unit')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
      ]);

    const inventory = inventoryResults[0] || {};
    const summary = (inventory.summary || [])[0] || {
      totalProducts: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      totalInventoryValue: 0,
    };
    const totalProducts = summary.totalProducts || 0;
    const categoryDistribution = (inventory.categories || []).map((item) => ({
      category: item._id,
      count: item.count,
      percentage:
        totalProducts > 0 ? Math.round((item.count / totalProducts) * 100) : 0,
    }));

    return res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        totalSuppliers,
        lowStockCount: summary.lowStockCount || 0,
        outOfStockCount: summary.outOfStockCount || 0,
        totalInventoryValue: summary.totalInventoryValue || 0,
        categoryDistribution,
        recentTransactions,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboardSummary };
