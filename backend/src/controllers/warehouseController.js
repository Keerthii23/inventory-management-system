const mongoose = require('mongoose');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function getWarehouses(req, res, next) {
  try {
    const warehouses = await Warehouse.find().sort({ name: 1 });
    return res.status(200).json({
      success: true,
      count: warehouses.length,
      data: warehouses,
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

    const warehouse = await Warehouse.findByIdAndDelete(req.params.id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found',
      });
    }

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
