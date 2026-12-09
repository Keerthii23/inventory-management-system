# Release Checklist

Use this checklist before promoting a release to a production environment.

## Source and CI

- [ ] Confirm the release commit is on `main` and the working tree is clean.
- [ ] Review all changes included in the release and confirm no unrelated branches are being deployed.
- [ ] Confirm backend unit and MongoDB integration tests pass.
- [ ] Confirm frontend ESLint and production build pass.
- [ ] Confirm backend and frontend Docker images build.
- [ ] Confirm CodeQL has completed and review any findings.
- [ ] Review Dependabot alerts and outstanding dependency updates.

## Configuration and infrastructure

- [ ] Set `NODE_ENV=production`.
- [ ] Configure a reachable MongoDB URI with authentication, TLS, backups, and restricted network access.
- [ ] Set a unique `JWT_SECRET` with at least 32 random characters using a secret manager.
- [ ] Set `CORS_ORIGIN` to the exact browser origin(s), comma-separated when needed.
- [ ] Build the frontend with `VITE_API_URL` set to the publicly reachable backend URL.
- [ ] Confirm secrets and production connection strings are not committed to Git.
- [ ] Configure HTTPS termination, reverse proxy limits, logging, monitoring, and alerting.

## Database protection

- [ ] Create a pre-release MongoDB backup using [the backup guide](DATABASE_BACKUP.md).
- [ ] Verify the backup checksum.
- [ ] Perform a restore drill against a separate staging database.
- [ ] Confirm the rollback plan and responsible operator.

## Application smoke tests

- [ ] Verify `GET /api/health` returns HTTP 200.
- [ ] Verify `GET /api/ready` returns HTTP 200 only after MongoDB is connected.
- [ ] Verify login, logout, session expiry, and protected-route behavior.
- [ ] Verify staff and admin permissions, including admin-only user/settings operations.
- [ ] Create, update, search, and view a product.
- [ ] Verify stock-in, stock-out, stock adjustment, and reservation constraints.
- [ ] Verify partial and final purchase-order receipts do not duplicate inventory.
- [ ] Verify customer-order fulfillment and duplicate fulfillment protection.
- [ ] Verify supplier returns cannot consume reserved stock.
- [ ] Verify warehouse transfers and confirm their current single-warehouse-per-product limitation is understood.
- [ ] Verify reports, CSV export, notifications, and audit history.
- [ ] Confirm the frontend can reach the backend from the actual deployed browser origin.

## Release and rollback

- [ ] Create a version tag such as `v1.0.0` on the approved commit.
- [ ] Push the tag to trigger the Release Validation workflow.
- [ ] Wait for the reusable full validation workflow to complete successfully.
- [ ] Deploy the exact commit that passed release validation.
- [ ] Run the smoke tests again against production.
- [ ] If a critical issue appears, roll back the application image and follow the database recovery plan; do not restore an old database backup without assessing data loss.

## Known design limitation

A product currently stores one warehouse assignment. Partial stock balances for the same product across multiple warehouses require a dedicated per-warehouse inventory model before that workflow can be considered fully supported.
