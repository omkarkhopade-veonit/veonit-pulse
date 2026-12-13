"""Exercise the scan ingestion contract on a disposable synthetic database."""
import sqlite3
from pathlib import Path
from unittest import TestCase, main


class ScanEvidence(TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.db.execute('PRAGMA foreign_keys=ON')
        root = Path(__file__).resolve().parents[1]
        for migration in sorted((root / 'migrations').glob('*.sql')):
            self.db.executescript(migration.read_text())
        self.db.executescript((root / 'db/seed.sql').read_text())
        self.upload(1)

    def upload(self, version):
        self.db.execute("INSERT INTO employee_documents(owner,category,version,object_key,bytes) VALUES(2,1,?,?,8)", (version, str(version)))
        self.db.execute("INSERT INTO document_scan_jobs(job_id,document_id,version,object_key,sha256) VALUES(?,?,?,?,?)",
                        (str(version), version, version, str(version), 'a' * 64))

    def result(self, outcome='clean', **overrides):
        fields = dict(job='1', version=1, key='1', digest='a' * 64, scanner='isolated-test', outcome=outcome)
        self.db.execute("""INSERT INTO document_scan_results VALUES
            (:job,:version,:key,:digest,:scanner,CURRENT_TIMESTAMP,:outcome)""", fields | overrides)

    def test_mismatches(self):
        for mismatch in [dict(job='unknown'), dict(version=2), dict(key='wrong'), dict(digest='b' * 64), dict(scanner='')]:
            with self.subTest(mismatch=mismatch), self.assertRaises(sqlite3.IntegrityError):
                self.result(**mismatch)

    def test_clean_replay_and_replacement(self):
        self.result()
        self.assertEqual(self.db.execute('SELECT status FROM releasable_documents').fetchall(), [('pending_review',)])
        with self.assertRaises(sqlite3.IntegrityError):
            self.result()
        self.upload(2)
        self.assertFalse(self.db.execute('SELECT id FROM releasable_documents').fetchall())

    def test_late_clean(self):
        self.upload(2)
        with self.assertRaises(sqlite3.IntegrityError):
            self.result()

    def test_failed_scan(self):
        self.result('failed')
        self.assertFalse(self.db.execute('SELECT id FROM releasable_documents').fetchall())

    def test_threat(self):
        self.result('threat')
        self.assertFalse(self.db.execute('SELECT id FROM releasable_documents').fetchall())


if __name__ == '__main__':
    main()
