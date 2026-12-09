# REST API Reference

Base path: `/api`. All business endpoints require a bearer token unless marked public.

## Authentication

Send `Authorization: Bearer <token>` with authenticated requests.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register an account. First account is admin; subsequent accounts are staff. |
| POST | `/auth/login` | Public | Authenticate and receive a token. |
| GET | `/auth/me` | Authenticated | Get the current user. |
| GET | `/auth/users` | Admin | List users. |
| PATCH | `/auth/users/:id/role` | Admin | Change a user's role. |

## Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Liveness: API process is responding. |
| GET | `/ready` | Readiness: HTTP 200 when MongoDB is connected, otherwise HTTP 503. |

## Inventory and master data

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/products` | List/search and create products. |
| GET, PUT, DELETE | `/products/:id` | Read, update, or delete a product. Delete is admin-only. |
| POST | `/products/bulk-import` | Admin-only bulk import. |
| GET | `/products/low-stock` | Low-stock products. |
| GET | `/products/expiring` | Products nearing expiry. |
| GET | `/products/barcode/:code` | Barcode lookup. |
| GET, POST | `/categories` | List and create categories. |
| GET, PUT, DELETE | `/categories/:id` | Read, update, or delete a category. Delete is admin-only. |
| GET, POST | `/suppliers` | List and create suppliers. |
| GET, PUT, DELETE | `/suppliers/:id` | Read, update, or delete a supplier. Delete is admin-only. |
| GET, POST | `/warehouses` | List and create warehouses. |
| GET | `/warehouses/:id/inventory` | Read warehouse inventory. |
| PUT, DELETE | `/warehouses/:id` | Update or delete a warehouse. Delete is admin-only. |

## Stock operations

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/stock/in` | Add stock. |
| POST | `/stock/out` | Remove only unreserved stock. |
| POST | `/stock/adjust` | Admin-only adjustment; cannot reduce stock below reserved quantity. |
| GET | `/stock/transactions` | Transaction history. |
| GET, POST | `/stock-transfers` | List and create transfers. |
| GET, POST | `/reservations` | List and create reservations. |
| POST | `/reservations/:id/release` | Release an active reservation. |
| POST | `/reservations/:id/fulfill` | Fulfill an active reservation. |
| GET, POST | `/returns` | List and record returns. |

**Warehouse limitation:** each product currently has one warehouse assignment. Transfers involving a warehouse move the product's full recorded quantity; partial distribution across warehouses requires a future per-warehouse stock-balance model. Custom-location transfer records can represent partial movements without changing the warehouse assignment.

## Procurement and customer orders

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/purchase-orders` | List and create purchase orders. |
| POST | `/purchase-orders/:id/order` | Mark a pending order as ordered. |
| POST | `/purchase-orders/:id/receive` | Receive all remaining quantities. |
| POST | `/purchase-orders/:id/goods-receipt` | Record a partial or full goods receipt. |
| POST | `/purchase-orders/:id/cancel` | Cancel an order that is not fully received. |
| GET | `/purchase-orders/goods-receipts` | List goods receipts. |
| GET | `/purchase-orders/reorder-suggestions` | Low-stock reorder suggestions. |
| GET, POST | `/customer-orders` | List and create customer orders. |
| POST | `/customer-orders/:id/fulfill` | Fulfill a pending customer order. |

## Dashboard, reports, and administration

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | Dashboard summary. |
| GET | `/reports/analytics` | Inventory analytics. |
| GET | `/reports/stock-movement` | Stock movement report. |
| GET | `/reports/valuation` | Inventory valuation report. |
| GET | `/reports/supplier-performance` | Supplier performance report. |
| GET | `/reports/export/csv` | CSV inventory export. |
| GET | `/notifications` | List notifications. |
| POST | `/notifications/sync` | Synchronize alerts. |
| PATCH | `/notifications/read-all` | Mark all notifications read. |
| PATCH | `/notifications/:id/read` | Mark one notification read. |
| GET, POST | `/audit-logs` | Read audit logs; manual creation is admin-only. |
| GET | `/settings` | Read settings. |
| PUT | `/settings` | Admin-only settings update. |

## Common response and error conventions

Successful responses generally include `success: true` and `data`; list endpoints may also include `count`.

| HTTP status | Meaning |
|---|---|
| 200 | Request succeeded. |
| 201 | Resource created. |
| 400 | Invalid input or business rule failed. |
| 401 | Missing, invalid, or expired token. |
| 403 | Insufficient permission or disallowed browser origin. |
| 404 | Resource or route not found. |
| 409 | Duplicate resource or conflicting state transition. |
| 413 | JSON body exceeds the 1 MB limit. |
| 429 | Rate limit exceeded. |
| 503 | Service/readiness dependency unavailable. |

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

After creation, change stock quantities and warehouse assignments through the dedicated inventory workflows rather than the product update endpoint.
