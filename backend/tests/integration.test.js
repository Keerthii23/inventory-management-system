const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

process.env.JWT_SECRET ||= require('node:crypto').randomBytes(48).toString('base64url');

const { app } = require('../src/server');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Reservation = require('../src/models/Reservation');
const StockTransaction = require('../src/models/StockTransaction');
const Supplier = require('../src/models/Supplier');
const PurchaseOrder = require('../src/models/PurchaseOrder');
const GoodsReceipt = require('../src/models/GoodsReceipt');
const CustomerOrder = require('../src/models/CustomerOrder');
const AuditLog = require('../src/models/AuditLog');
const { hashPassword, signToken } = require('../src/utils/authUtils');

test(
  'MongoDB-backed inventory reservation and stock workflows',
  { skip: !process.env.MONGO_URI },
  async () => {
    await mongoose.connect(process.env.MONGO_URI);
    await mongoose.connection.dropDatabase();

    const user = await User.create({
      name: 'Integration Admin',
      email: 'integration-admin@example.test',
      passwordHash: hashPassword('IntegrationPassword123!'),
      role: 'admin',
    });
    const token = signToken({ id: user._id, role: user.role });
    const product = await Product.create({
      name: 'Integration Test Product',
      sku: 'INT-TEST-001',
      category: 'Integration',
      price: 12.5,
      quantity: 10,
      reorderLevel: 2,
    });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    try {
      const invalidRegistration = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Invalid Email User',
          email: 'not-an-email',
          password: 'Password123!',
        }),
      });
      assert.equal(invalidRegistration.status, 400);

      const duplicateRegistration = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Duplicate Admin',
          email: 'integration-admin@example.test',
          password: 'Password123!',
        }),
      });
      assert.equal(duplicateRegistration.status, 409);

      const readinessResponse = await fetch(`${baseUrl}/api/ready`);
      assert.equal(readinessResponse.status, 200);
      const readinessBody = await readinessResponse.json();
      assert.equal(readinessBody.database, 'connected');

      const unauthorized = await fetch(`${baseUrl}/api/products`);
      assert.equal(unauthorized.status, 401);

      const productsResponse = await fetch(`${baseUrl}/api/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(productsResponse.status, 200);
      const productsBody = await productsResponse.json();
      assert.equal(productsBody.data.length, 1);

      const invalidWarehouseProduct = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Invalid Warehouse Product',
          sku: 'INT-INVALID-WH',
          category: 'Integration',
          price: 1,
          quantity: 1,
          warehouseId: 'not-a-valid-object-id',
        }),
      });
      assert.equal(invalidWarehouseProduct.status, 400);

      const createdProductResponse = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Mass Assignment Test Product',
          sku: 'INT-MASS-001',
          category: 'Integration',
          price: 2,
          quantity: 4,
          reservedQuantity: 4,
          createdAt: '2000-01-01T00:00:00.000Z',
        }),
      });
      assert.equal(createdProductResponse.status, 201);
      const createdProductBody = await createdProductResponse.json();
      assert.equal(createdProductBody.data.reservedQuantity, 0);
      assert.notEqual(
        new Date(createdProductBody.data.createdAt).getFullYear(),
        2000
      );

      const reservationResponse = await fetch(`${baseUrl}/api/reservations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(product._id),
          quantity: 7,
          reservedFor: 'Integration test order',
        }),
      });
      assert.equal(reservationResponse.status, 201);
      const reservationBody = await reservationResponse.json();
      const reservationId = reservationBody.data._id;

      const blockedStockOut = await fetch(`${baseUrl}/api/stock/out`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ productId: String(product._id), quantity: 4 }),
      });
      assert.equal(blockedStockOut.status, 400);

      const allowedStockOut = await fetch(`${baseUrl}/api/stock/out`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ productId: String(product._id), quantity: 3 }),
      });
      assert.equal(allowedStockOut.status, 200);

      const fulfillment = await fetch(
        `${baseUrl}/api/reservations/${reservationId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(fulfillment.status, 200);

      const duplicateFulfillment = await fetch(
        `${baseUrl}/api/reservations/${reservationId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(duplicateFulfillment.status, 409);

      const finalProduct = await Product.findById(product._id);
      assert.equal(finalProduct.quantity, 0);
      assert.equal(finalProduct.reservedQuantity, 0);

      const finalReservation = await Reservation.findById(reservationId);
      assert.equal(finalReservation.status, 'FULFILLED');

      const transactions = await StockTransaction.find({ product: product._id });
      assert.equal(transactions.length, 2);

      const categoryResponse = await fetch(`${baseUrl}/api/categories`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Integration Category', description: 'Created in integration test' }),
      });
      assert.equal(categoryResponse.status, 201);

      const supplierResponse = await fetch(`${baseUrl}/api/suppliers`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Integration Supplier', email: 'supplier@example.test' }),
      });
      assert.equal(supplierResponse.status, 201);
      const supplierBody = await supplierResponse.json();
      const supplierId = supplierBody.data._id;

      const warehouseResponse = await fetch(`${baseUrl}/api/warehouses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Integration Warehouse', code: 'INT-WH' }),
      });
      assert.equal(warehouseResponse.status, 201);

      const supplier = await Supplier.findById(supplierId);
      const procurementProduct = await Product.create({
        name: 'Partial Receipt Product',
        sku: 'INT-PO-001',
        category: 'Integration',
        price: 5,
        quantity: 0,
      });
      const purchaseOrderResponse = await fetch(`${baseUrl}/api/purchase-orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          orderNumber: 'INT-PO-001',
          supplier: String(supplier._id),
          items: [{
            product: String(procurementProduct._id),
            quantity: 5,
            unitCost: 5,
          }],
        }),
      });
      assert.equal(purchaseOrderResponse.status, 201);
      const purchaseOrderBody = await purchaseOrderResponse.json();
      const purchaseOrderId = purchaseOrderBody.data._id;
      const purchaseOrder = await PurchaseOrder.findById(purchaseOrderId);

      const partialReceipt = await fetch(
        `${baseUrl}/api/purchase-orders/${purchaseOrder._id}/goods-receipt`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            items: [{ product: String(procurementProduct._id), receivedQuantity: 2 }],
          }),
        }
      );
      assert.equal(partialReceipt.status, 201);

      const legacyReceive = await fetch(
        `${baseUrl}/api/purchase-orders/${purchaseOrder._id}/receive`,
        { method: 'POST', headers }
      );
      assert.equal(legacyReceive.status, 200);
      const legacyReceiveBody = await legacyReceive.json();
      assert.equal(legacyReceiveBody.data.status, 'RECEIVED');
      assert.equal(legacyReceiveBody.data.items[0].receivedQuantity, 5);

      const finalProcurementProduct = await Product.findById(procurementProduct._id);
      assert.equal(finalProcurementProduct.quantity, 5);

      const receipts = await GoodsReceipt.find({ purchaseOrder: purchaseOrder._id });
      assert.equal(receipts.length, 2);

      const orderProductA = await Product.create({
        name: 'Customer Order Product A',
        sku: 'INT-CO-001',
        category: 'Integration',
        price: 10,
        quantity: 10,
        reservedQuantity: 5,
      });
      const orderProductB = await Product.create({
        name: 'Customer Order Product B',
        sku: 'INT-CO-002',
        category: 'Integration',
        price: 20,
        quantity: 5,
        reservedQuantity: 4,
      });

      const customerOrderResponse = await fetch(`${baseUrl}/api/customer-orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          orderNumber: 'INT-CO-001',
          customerName: 'Integration Customer',
          items: [
            { product: String(orderProductA._id), quantity: 3 },
            { product: String(orderProductB._id), quantity: 1 },
          ],
        }),
      });
      assert.equal(customerOrderResponse.status, 201);
      const customerOrderBody = await customerOrderResponse.json();
      const customerOrderId = customerOrderBody.data._id;

      await Product.findByIdAndUpdate(orderProductB._id, {
        $set: { quantity: 4 },
      });
      const failedFulfillment = await fetch(
        `${baseUrl}/api/customer-orders/${customerOrderId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(failedFulfillment.status, 409);
      const rolledBackProductA = await Product.findById(orderProductA._id);
      assert.equal(rolledBackProductA.quantity, 10);
      const pendingOrder = await CustomerOrder.findById(customerOrderId);
      assert.equal(pendingOrder.status, 'PENDING');

      await Product.findByIdAndUpdate(orderProductB._id, {
        $set: { quantity: 5 },
      });
      const successfulFulfillment = await fetch(
        `${baseUrl}/api/customer-orders/${customerOrderId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(successfulFulfillment.status, 200);
      const duplicateCustomerOrderFulfillment = await fetch(
        `${baseUrl}/api/customer-orders/${customerOrderId}/fulfill`,
        { method: 'POST', headers }
      );
      assert.equal(duplicateCustomerOrderFulfillment.status, 409);

      const finalOrderProductA = await Product.findById(orderProductA._id);
      const finalOrderProductB = await Product.findById(orderProductB._id);
      assert.equal(finalOrderProductA.quantity, 7);
      assert.equal(finalOrderProductA.reservedQuantity, 5);
      assert.equal(finalOrderProductB.quantity, 4);
      assert.equal(finalOrderProductB.reservedQuantity, 4);

      const reservationToReleaseResponse = await fetch(`${baseUrl}/api/reservations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(orderProductA._id),
          quantity: 1,
          reservedFor: 'Release audit test',
        }),
      });
      assert.equal(reservationToReleaseResponse.status, 201);
      const reservationToReleaseBody = await reservationToReleaseResponse.json();
      const releaseResponse = await fetch(
        `${baseUrl}/api/reservations/${reservationToReleaseBody.data._id}/release`,
        { method: 'POST', headers }
      );
      assert.equal(releaseResponse.status, 200);

      const transferResponse = await fetch(`${baseUrl}/api/stock-transfers`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(orderProductA._id),
          fromLocation: 'Aisle A',
          toLocation: 'Aisle B',
          quantity: 1,
        }),
      });
      assert.equal(transferResponse.status, 201);

      const blockedSupplierReturn = await fetch(`${baseUrl}/api/returns`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(orderProductB._id),
          type: 'SUPPLIER_RETURN',
          quantity: 1,
          reason: 'Reserved stock must remain available',
        }),
      });
      assert.equal(blockedSupplierReturn.status, 400);

      const customerReturn = await fetch(`${baseUrl}/api/returns`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(orderProductB._id),
          type: 'CUSTOMER_RETURN',
          quantity: 2,
          reason: 'Customer returned unopened item',
        }),
      });
      assert.equal(customerReturn.status, 201);

      const allowedSupplierReturn = await fetch(`${baseUrl}/api/returns`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productId: String(orderProductB._id),
          type: 'SUPPLIER_RETURN',
          quantity: 2,
          reason: 'Return excess unreserved stock',
        }),
      });
      assert.equal(allowedSupplierReturn.status, 201);

      const finalReturnProduct = await Product.findById(orderProductB._id);
      assert.equal(finalReturnProduct.quantity, 4);
      assert.equal(finalReturnProduct.reservedQuantity, 4);

      const auditActions = await AuditLog.find({
        action: { $in: ['CREATE_CATEGORY', 'CREATE_SUPPLIER', 'CREATE_WAREHOUSE', 'CREATE_PURCHASE_ORDER', 'CREATE_GOODS_RECEIPT', 'RECEIVE_PURCHASE_ORDER', 'CREATE_RESERVATION', 'RELEASE_RESERVATION', 'FULFILL_RESERVATION', 'CREATE_STOCK_TRANSFER', 'CREATE_RETURN'] },
      }).distinct('action');
      for (const action of ['CREATE_CATEGORY', 'CREATE_SUPPLIER', 'CREATE_WAREHOUSE', 'CREATE_PURCHASE_ORDER', 'CREATE_GOODS_RECEIPT', 'RECEIVE_PURCHASE_ORDER', 'CREATE_RESERVATION', 'RELEASE_RESERVATION', 'FULFILL_RESERVATION', 'CREATE_STOCK_TRANSFER', 'CREATE_RETURN']) {
        assert.ok(auditActions.includes(action), `Missing audit event: ${action}`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  }
);
