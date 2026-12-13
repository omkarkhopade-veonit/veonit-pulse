# Database evaluation · Step 5 decision

Evaluate Cloudflare D1 (SQLite with Drizzle) against Drizzle with hosted MySQL and a Workers-compatible driver such as mysql2. Assess Hyperdrive connectivity separately from MySQL hosting, cost and operational ownership. No free provider or production capacity is assumed.

Test representative workloads for 100–500 employees. Demonstrate unique and foreign keys, concurrent effective-dated allocations, atomic leave ledger changes and duplicate approval prevention under retries. Compare Workers and Drizzle support, transaction guarantees, latency, query plans, connection limits, migrations and rollback. Measure restore from backups, residency, encryption and access controls. Record recurring cost, quotas, maintenance and approved hosting before selecting an engine. Both remain unconfigured.

December 13 update: D1 now runs locally with the DB binding and local Worker integration tests. Production selection and managed MySQL evaluation remain open. See DATABASE_SCHEMA.md.
