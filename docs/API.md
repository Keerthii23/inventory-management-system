# REST API Reference

Base path: `/api`

The API is served by the Express backend (port `5000` by default). All business endpoints require a bearer token unless explicitly marked public.

## Authentication

Send the access token in the request header:

```http
Authorization: Bearer <token>
```

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register an account. The first registered account is assigned the admin role; later registrations receive staff role. |
| POST | `/auth/login` | Public | Authenticate and receive a token and user profile. |
| GET | `/auth/me` | Authenticated | Return the current user. |
| GET | `/auth/users` | Admin | List users. |
| PATCH | `/auth/users/:id/role` | Admin | Change a user's role. |

## Health and readiness

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Liveness: confirms the API process is responding. |
| GET | `/ready` | Readiness: returns HTTP 200 only when MongoDB is connected; otherwise HTTP 503. |

## Inventory and master data

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/products` | Search/list products and create a product. |
| GET, PUT, DELETE | `/products/:id` | Read, update, or delete a product. Delete is admin-only. |
| POST | `/products/bulk-import` | Admin-only bulk product import. |
| GET | `/products/low-stock` | List low-stock products. |
| GET | `/products/expiring` | List products nearing expiry. |
| GET | `/products/barcode/:code` | Find a product by barcode. |
| GET, POST | `/categories` | List and create categories. |
| GET, PUT, DELETE | `/categories/:id` | Read, update, or delete a category. Delete is admin-only. |
| GET, POST | `/suppliers` | List and create suppliers. |
| GET, PUT, DELETE | `/suppliers/:id` | Read, update, or delete a supplier. Delete is admin-only. |
| GET, POST | `/warehouses` | List and create warehouses. |
| GET | `/warehouses/:id/inventory` | Read products assigned to a warehouse. |
| PUT, DELETE | `/warehouses/:id` | Update or delete a warehouse. Delete is admin-only. |

## Stock operations

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/stock/in` | Add stock. |
| POST | `/stock/out` | Remove only unreserved stock. |
| POST | `/stock/adjust` | Admin-only stock adjustment; quantity cannot be set below reserved quantity. |
| GET | `/stock/transactions` | List stock transaction history. |
| GET, POST | `/stock-transfers` | List and create stock transfers. |
| GET, POST | `/reservations` | List and create stock reservations. |
| POST | `/reservations/:id/release` | Release an active reservation. |
| POST | `/reservations/:id/fulfill` | Fulfill an active reservation and deduct stock. |
| GET, POST | `/returns` | List and record product returns. |

**Warehouse transfer limitation:** the current product record stores one warehouse assignment per product. Transfers involving a warehouse therefore move the product's full recorded quantity; partial stock distribution across multiple warehouses requires a future per-warehouse stock-balance model. Custom-location transfer records can represent partial movements without changing the product's warehouse assignment.

## Procurement and customer orders

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/purchase-orders` | List and create purchase orders. |
| POST | `/purchase-orders/:id/order` | Mark a pending purchase order as ordered. |
| POST | `/purchase-orders/:id/receive` | Receive all remaining quantities on a purchase order. |
| POST | `/purchase-orders/:id/goods-receipt` | Record a partial or full goods receipt. |
| POST | `/purchase-orders/:id/cancel` | Cancel a purchase order that is not fully received. |
| GET | `/purchase-orders/goods-receipts` | List goods receipts. |
| GET | `/purchase-orders/reorder-suggestions` | List low-stock reorder suggestions. |
| GET, POST | `/customer-orders` | List and create customer orders. |
| POST | `/customer-orders/:id/fulfill` | Fulfill a pending customer order. |

## Dashboard, reports, and administration

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | Dashboard inventory summary. |
| GET | `/reports/analytics` | Inventory analytics. |
| GET | `/reports/stock-movement` | Stock movement report. |
| GET | `/reports/valuation` | Inventory valuation report. |
| GET | `/reports/supplier-performance` | Supplier performance report. |
| GET | `/reports/export/csv` | Export inventory data as CSV. |
| GET | `/notifications` | List notifications. |
| POST | `/notifications/sync` | Synchronize generated alerts. |
| PATCH | `/notifications/read-all` | Mark all notifications as read. |
| PATCH | `/notifications/:id/read` | Mark one notification as read. |
| GET, POST | `/audit-logs` | Read audit logs; manual log creation is admin-only. |
| GET | `/settings` | Read application settings. |
| PUT | `/settings` | Admin-only settings update. |

## Common response and error conventions

Successful responses generally include `success: true` and a `data` property. List endpoints may also include `count`.

| HTTP status | Meaning |
|---|---|
| 200 | Request succeeded. |
| 201 | Resource created. |
| 400 | Invalid input or business-rule validation failed. |
| 401 | Missing, invalid, or expired authentication token. |
| 403 | Authenticated user lacks permission or browser origin is not allowed. |
| 404 | Resource or route not found. |
| 409 | Duplicate resource or conflicting state transition. |
| 413 | JSON request body exceeds the 1 MB limit. |
| 429 | Rate limit exceeded. |
| 503 | Service or readiness dependency is unavailable. |

## Example: create a product

```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "name": "Wireless Mouse",
  "sku": "ACC-MOUSE-001",
  "category": "Accessories",
  "price": 24.99,
  "quantity": 40,
  "reorderLevel": 8,
  "unit": "pcs"
}
```

Stock quantity and warehouse assignment changes after creation must use the dedicated inventory workflows rather than the product update endpoint.
