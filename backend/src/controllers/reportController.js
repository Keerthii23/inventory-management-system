const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const StockTransaction = require('../models/StockTransaction');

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

module.exports = {
  getInventoryAnalytics,
  getStockMovementReport,
  getInventoryValuationReport,
  getSupplierPerformanceReport,
  exportInventoryCsv,
};

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * @desc    Export inventory report as CSV
 * @route   GET /api/reports/export/csv
 */
async function exportInventoryCsv(req, res, next) {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && String(category).trim()) {
      filter.category = String(category).trim();
    }

    const products = await Product.find(filter).sort({ name: 1 }).lean();

    const headers = [
      'Name',
      'SKU',
      'Category',
      'Supplier',
      'Price',
      'Quantity',
      'ReorderLevel',
      'Unit',
      'TotalValue',
    ];

    const rows = products.map((p) => {
      const qty = p.quantity || 0;
      const price = p.price || 0;
      return [
        p.name,
        p.sku,
        p.category,
        p.supplier || '',
        price.toFixed(2),
        qty,
        p.reorderLevel ?? 10,
        p.unit || 'pcs',
        (qty * price).toFixed(2),
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csv = [headers.join(','), ...rows].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="inventory-report.csv"'
    );
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get supplier performance report
 * @route   GET /api/reports/supplier-performance
 */
async function getSupplierPerformanceReport(req, res, next) {
  try {
    const orders = await PurchaseOrder.find()
      .populate('supplier', 'name email')
      .lean();

    const statsMap = {};
    for (const order of orders) {
      const supId = order.supplier?._id
        ? String(order.supplier._id)
        : 'unknown';
      if (!statsMap[supId]) {
        statsMap[supId] = {
          supplierId: supId,
          supplierName: order.supplier?.name || 'Unknown Supplier',
          totalOrders: 0,
          receivedOrders: 0,
          cancelledOrders: 0,
          totalSpend: 0,
        };
      }
      statsMap[supId].totalOrders += 1;
      if (order.status === 'RECEIVED') {
        statsMap[supId].receivedOrders += 1;
        const orderTotal = (order.items || []).reduce(
          (sum, i) => sum + (i.quantity || 0) * (i.unitCost || 0),
          0
        );
        statsMap[supId].totalSpend += orderTotal;
      } else if (order.status === 'CANCELLED') {
        statsMap[supId].cancelledOrders += 1;
      }
    }

    const report = Object.values(statsMap).map((s) => ({
      ...s,
      fulfillmentRate:
        s.totalOrders > 0
          ? Math.round((s.receivedOrders / s.totalOrders) * 100)
          : 0,
    }));

    return res.status(200).json({
      success: true,
      data: report.sort((a, b) => b.totalSpend - a.totalSpend),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get inventory valuation report
 * @route   GET /api/reports/valuation
 */
async function getInventoryValuationReport(req, res, next) {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && String(category).trim()) {
      filter.category = String(category).trim();
    }

    const products = await Product.find(filter).sort({ name: 1 }).lean();

    let totalValuation = 0;
    let totalUnits = 0;

    const items = products.map((p) => {
      const qty = p.quantity || 0;
      const price = p.price || 0;
      const totalValue = qty * price;
      totalValuation += totalValue;
      totalUnits += qty;
      return {
        _id: p._id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        quantity: qty,
        unit: p.unit || 'pcs',
        unitPrice: price,
        totalValue,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: items.length,
        totalUnits,
        totalValuation,
        averageUnitValue: totalUnits > 0 ? totalValuation / totalUnits : 0,
        items,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * @desc    Get stock movement report with optional date range & type
 * @route   GET /api/reports/stock-movement
 */
async function getStockMovementReport(req, res, next) {
  try {
    const { startDate, endDate, type } = req.query;
    const filter = {};

    if (type && ['IN', 'OUT', 'ADJUSTMENT'].includes(type)) {
      filter.type = type;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const transactions = await StockTransaction.find(filter)
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 })
      .lean();

    let totalIn = 0;
    let totalOut = 0;
    let totalAdjustments = 0;

    for (const tx of transactions) {
      if (tx.type === 'IN') totalIn += tx.quantity;
      else if (tx.type === 'OUT') totalOut += tx.quantity;
      else if (tx.type === 'ADJUSTMENT') totalAdjustments += 1;
    }

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalTransactions: transactions.length,
          totalIn,
          totalOut,
          totalAdjustments,
        },
        transactions,
      },
    });
  } catch (error) {
    return next(error);
  }
}
