"""Rehearse backup and restore using a read-only local Pulse database."""
from pathlib import Path
import sqlite3
import tempfile

root = Path(__file__).resolve().parents[1]
directory = root / '.wrangler/state/v3/d1'
candidates = []
for file in directory.rglob('*.sqlite'):
    with sqlite3.connect(file.resolve().as_uri() + '?mode=ro', uri=True) as db:
        if db.execute("SELECT count(*) FROM sqlite_master WHERE name IN ('employees','employee_documents','workflow_history')").fetchone()[0] == 3:
            candidates.append(file)
if len(candidates) != 1:
    raise SystemExit('Expected exactly one migrated Pulse D1 database in local Wrangler state')

tables = ['employees', 'assignments', 'timesheets', 'leave_requests', 'employee_documents',
          'document_scan_jobs', 'document_recoveries', 'audit_events', 'workflow_history']
with tempfile.TemporaryDirectory() as temp:
    source = sqlite3.connect(candidates[0].resolve().as_uri() + '?mode=ro', uri=True)
    backup = sqlite3.connect(Path(temp) / 'pulse-synthetic.sqlite')
    restored = sqlite3.connect(':memory:')
    try:
        source.execute('BEGIN')
        counts = [source.execute(f'SELECT count(*) FROM {table}').fetchone() for table in tables]
        source.backup(backup)
        backup.backup(restored)
        assert restored.execute('PRAGMA integrity_check').fetchone() == ('ok',)
        assert not restored.execute('PRAGMA foreign_key_check').fetchall()
        assert counts == [restored.execute(f'SELECT count(*) FROM {table}').fetchone() for table in tables]
        print('Restored populated local SQLite backup. Integrity, foreign keys and nine table counts passed.')
    finally:
        source.close()
        backup.close()
        restored.close()
