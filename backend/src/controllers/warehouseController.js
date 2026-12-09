const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const { recordAudit } = require('../utils/auditHelper');
const { isValidObjectId } = require('../utils/validators');

async function getWarehouses(req, res, next) {
  try {
    const [warehouses, counts] = await Promise.all([
      Warehouse.find().sort({ name: 1 }).lean(),
      Product.aggregate([
        { $match: { warehouseId: { $ne: null } } },
        { $group: { _id: '$warehouseId', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = {};
    for (const c of counts) {
      countMap[String(c._id)] = c.count;
    }
    const enriched = warehouses.map((w) => ({
      ...w,
      productCount: countMap[String(w._id)] || 0,
    }));
    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    return next(error);
  }
}

async function createWarehouse(req, res, next) {
  try {
    const name = req.body.name ? String(req.body.name).trim() : '';
    const code = req.body.code ? String(req.body.code).trim().toUpperCase() : '';
    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: 'Warehouse name and code are required',
      });
    }

    const warehouse = await Warehouse.create({
      name,
      code,
      location: req.body.location ? String(req.body.location).trim() : '',
      manager: req.body.manager ? String(req.body.manager).trim() : '',
      capacity: req.body.capacity ? Number(req.body.capacity) : 0,
    });
    await recordAudit({ action: 'CREATE_WAREHOUSE', entityType: 'Warehouse', entityId: warehouse._id, details: `Created warehouse ${warehouse.name} (${warehouse.code})`, req });

    return res.status(201).json({
      success: true,
      message: 'Warehouse created successfully',
      data: warehouse,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A warehouse with this name or code already exists',
      });
    }
    return next(error);
  }
}

async function updateWarehouse(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID',
      });
    }

    const name = req.body.name ? String(req.body.name).trim() : '';
    const code = req.body.code ? String(req.body.code).trim().toUpperCase() : '';
    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: 'Warehouse name and code are required',
      });
    }

    const warehouse = await Warehouse.findByIdAndUpdate(
      req.params.id,
      {
        name,
        code,
        location: req.body.location ? String(req.body.location).trim() : '',
        manager: req.body.manager ? String(req.body.manager).trim() : '',
        capacity: req.body.capacity ? Number(req.body.capacity) : 0,
      },
      { new: true, runValidators: true }
    );

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found',
      });
    }
    await recordAudit({ action: 'UPDATE_WAREHOUSE', entityType: 'Warehouse', entityId: warehouse._id, details: `Updated warehouse ${warehouse.name} (${warehouse.code})`, req });

    return res.status(200).json({
      success: true,
      message: 'Warehouse updated successfully',
      data: warehouse,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A warehouse with this name or code already exists',
      });
    }
    return next(error);
  }
}

async function deleteWarehouse(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID',
      });
    }

    const warehouse = await Warehouse.findById(req.params.id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found',
      });
    }

    const inUse = await Product.exists({ warehouseId: warehouse._id });
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete warehouse because it contains assigned products',
      });
    }

    await warehouse.deleteOne();
    await recordAudit({ action: 'DELETE_WAREHOUSE', entityType: 'Warehouse', entityId: warehouse._id, details: `Deleted warehouse ${warehouse.name} (${warehouse.code})`, req });

    return res.status(200).json({
      success: true,
      message: 'Warehouse deleted successfully',
      data: warehouse,
    });
  } catch (error) {
    return next(error);
  }
}

async function getWarehouseInventory(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID',
      });
    }
    const warehouse = await Warehouse.findById(req.params.id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found',
      });
    }
    const products = await Product.find({ warehouseId: warehouse._id }).sort({
      name: 1,
    });
    return res.status(200).json({
      success: true,
      data: { warehouse, products },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getWarehouses,
  getWarehouseInventory,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
};
