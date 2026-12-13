from pathlib import Path
import sqlite3

root = Path(__file__).resolve().parents[1]
with sqlite3.connect(':memory:') as db, sqlite3.connect(':memory:') as restored:
    db.execute('PRAGMA foreign_keys=ON')
    for file in sorted((root / 'migrations').glob('*.sql')):
        db.executescript(file.read_text(encoding='utf-8'))
    seed = (root / 'db/seed.sql').read_text(encoding='utf-8')
    db.executescript(seed)
    count = db.execute('SELECT count(*) FROM employees').fetchone()
    db.executescript(seed)
    assert db.execute('SELECT count(*) FROM employees').fetchone() == count
    db.backup(restored)
    assert restored.execute('PRAGMA integrity_check').fetchone() == ('ok',)
    assert not restored.execute('PRAGMA foreign_key_check').fetchall()
    assert restored.execute('SELECT count(*) FROM employees').fetchone() == count
    assert restored.execute('SELECT count(*) FROM assignments').fetchone() == (1,)
print('Fresh migrations, repeatable synthetic seed and local SQLite backup/restore passed')
