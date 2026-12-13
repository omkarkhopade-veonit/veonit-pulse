# Repeatable checks
Run the existing Vitest and UI regression suites. In a loopback dev session run scripts/local-session.mjs for admin and employee with --check. The admin test persists a department, rejects an invalid RM, creates an employee using the same number after rollback, verifies reload and rejects a duplicate. The employee test verifies 403 on the directory and department listing. Browser checks intentionally add synthetic records to the local database. In production-mode preview repeat the existing --production suite and verify local fixture cookies are denied.

# Step 5 private-document acceptance

Use the isolated fixture runner in LOCAL_MVP.md. Before scan, an owner's download and a reviewer's release must fail. After fixture-clean ingestion, download must still fail until an independent designated reviewer approves. A second release must fail. The owner must receive the exact synthetic bytes. An unrelated Leadership identity must be denied. Uploading a replacement must immediately block the previous version. Disposable SQLite tests also reject mismatched or stale results and confirm failed and threat outcomes cannot enter review.

Use QA_HANDOFF.md for the cross-module scenarios. Record independent manual results separately from automated local results.
