"""Inject metadata failures into disposable, seeded upload transactions."""
import sqlite3
from pathlib import Path
from unittest import TestCase, main


class UploadRecovery(TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:', isolation_level=None)
        self.addCleanup(self.db.close)
        self.db.execute('PRAGMA foreign_keys=ON')
        root = Path(__file__).resolve().parents[1]
        for migration in sorted((root / 'migrations').glob('*.sql')):
            self.db.executescript(migration.read_text())
        self.db.executescript((root / 'db/seed.sql').read_text())
        self.intent('first')

    def intent(self, key):
        self.db.execute("""INSERT INTO document_uploads(owner,request_key,category,object_key,sha256,bytes,base_version)
            VALUES(2,?,1,?,?,8,0)""", (key, key, 'b'*64))

    def finish(self, key):
        self.db.execute('UPDATE document_uploads SET finalized=1 WHERE request_key=? AND finalized=0', (key,))

    def count(self, table):
        return self.db.execute(f'SELECT count(*) FROM {table}').fetchone()[0]

    def test_interrupted_before_storage_write(self):
        self.assertEqual(self.count('employee_documents'), 0)
        self.assertEqual(self.count('document_scan_jobs'), 0)
        self.assertEqual(self.db.execute('SELECT finalized FROM document_uploads').fetchone(), (0,))

    def test_metadata_failure_then_retry(self):
        self.db.executescript("""CREATE TRIGGER simulate_failure BEFORE INSERT ON document_scan_jobs
            BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;""")
        with self.assertRaises(sqlite3.IntegrityError):
            self.finish('first')
        self.assertEqual(self.count('employee_documents'), 0)
        self.assertEqual(self.db.execute('SELECT finalized FROM document_uploads').fetchone(), (0,))
        self.db.execute('DROP TRIGGER simulate_failure')
        self.finish('first')
        self.finish('first')
        self.assertEqual(self.count('employee_documents'), 1)
        self.assertEqual(self.count('document_scan_jobs'), 1)
        self.assertEqual(self.db.execute("SELECT count(*) FROM audit_events WHERE event='document.quarantined'").fetchone(), (1,))

    def test_stale_retry_after_replacement(self):
        self.intent('second')
        self.finish('second')
        with self.assertRaises(sqlite3.IntegrityError):
            self.finish('first')
        self.assertEqual(self.db.execute('SELECT object_key,status FROM employee_documents').fetchall(), [('second','quarantined')])


if __name__ == '__main__':
    main()
