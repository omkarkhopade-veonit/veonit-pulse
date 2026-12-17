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
    def create_location(request_id, name):
        with db:
            db.execute('INSERT INTO audit_request_context VALUES(1,1,?,NULL)', (request_id,))
            db.execute('INSERT INTO locations(name) VALUES(?)', (name,))
            db.execute('DELETE FROM audit_request_context')

    create_location('fixture-first', 'Audit fixture')
    try:
        create_location('fixture-conflict', 'Audit fixture')
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError('Duplicate location accepted')
    assert db.execute('SELECT count(*) FROM audit_request_context').fetchone() == (0,)
    create_location('fixture-second', 'Second audit fixture')
    events = db.execute(
        "SELECT request_id, actor_id, resource_ref, metadata FROM audit_events "
        "WHERE event='location.created' ORDER BY id"
    ).fetchall()
    assert [row[0] for row in events] == ['fixture-first', 'fixture-second']
    assert all(row[1] == 1 and row[2].startswith('locations/') and row[3] == '{"archived":0}' for row in events)
    assert events[0][2] != events[1][2]
    with db:
        db.execute("DELETE FROM role_grants WHERE employeeId=2 AND role='employee'")
    assert db.execute(
        "SELECT actor_id, request_id, source, json_extract(metadata,'$.permission') "
        "FROM system_audit_events WHERE event='grant.revoked' AND subject_id=2"
    ).fetchone() == (None, None, 'database', 'employee')
print('Audit transaction rollback, request isolation and out-of-band grant provenance passed')
print('Fresh migrations, repeatable synthetic seed and local SQLite backup/restore passed')
