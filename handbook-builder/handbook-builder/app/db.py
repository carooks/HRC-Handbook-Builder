"""SQLite database initialization and client management."""
import os
import json
import sqlite3
from datetime import datetime
from pathlib import Path

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(APP_DIR, "clients.db")
CLIENTS_DIR = os.path.join(APP_DIR, "clients_data")

def init_db():
    """Initialize SQLite database schema."""
    Path(CLIENTS_DIR).mkdir(exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.execute("""CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT,
        last_handbook_date TEXT,
        status TEXT DEFAULT 'draft',
        notes TEXT
    )""")

    c.execute("""CREATE TABLE IF NOT EXISTS handbooks (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        base_template TEXT,
        intake_data TEXT,
        roster_data TEXT,
        generated_md TEXT,
        created_at TEXT,
        is_final INTEGER DEFAULT 0,
        FOREIGN KEY(client_id) REFERENCES clients(id)
    )""")

    c.execute("""CREATE TABLE IF NOT EXISTS handbook_files (
        id TEXT PRIMARY KEY,
        handbook_id TEXT,
        file_type TEXT,
        file_path TEXT,
        uploaded_at TEXT,
        FOREIGN KEY(handbook_id) REFERENCES handbooks(id)
    )""")

    conn.commit()
    conn.close()

def get_db():
    """Get database connection."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def list_clients():
    """List all clients with lifecycle status."""
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, name, created_at, last_handbook_date, status FROM clients ORDER BY created_at DESC")
    clients = []
    for row in c.fetchall():
        client = dict(row)
        client['lifecycle'] = compute_lifecycle(row['last_handbook_date'])
        clients.append(client)
    conn.close()
    return clients

def compute_lifecycle(last_handbook_date):
    """Compute lifecycle status: None, 'update_available', 'overdue'."""
    if not last_handbook_date:
        return None
    try:
        last = datetime.fromisoformat(last_handbook_date)
        now = datetime.now()
        months_ago = (now.year - last.year) * 12 + (now.month - last.month)
        if months_ago >= 12:
            return 'overdue'
        elif months_ago >= 10:
            return 'update_available'
    except:
        pass
    return None

def create_client(name, notes=""):
    """Create a new client."""
    from uuid import uuid4
    client_id = str(uuid4())[:8]
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()
    c.execute("""INSERT INTO clients (id, name, created_at, status, notes)
                 VALUES (?, ?, ?, ?, ?)""", (client_id, name, now, 'draft', notes))
    conn.commit()
    conn.close()

    # Create client directory
    client_dir = os.path.join(CLIENTS_DIR, client_id)
    Path(client_dir).mkdir(exist_ok=True)
    Path(os.path.join(client_dir, "handbooks")).mkdir(exist_ok=True)

    return client_id

def get_client(client_id):
    """Get client details with handbook history."""
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, name, created_at, last_handbook_date, status, notes FROM clients WHERE id = ?", (client_id,))
    row = c.fetchone()
    client = dict(row) if row else None

    if client:
        # Get handbook history
        c.execute("""SELECT id, base_template, created_at, is_final FROM handbooks
                     WHERE client_id = ? ORDER BY created_at DESC""", (client_id,))
        client['handbooks'] = [dict(row) for row in c.fetchall()]
        client['lifecycle'] = compute_lifecycle(client['last_handbook_date'])

    conn.close()
    return client

def create_handbook(client_id, base_template, intake_data, roster_data):
    """Create a new handbook record."""
    from uuid import uuid4
    handbook_id = str(uuid4())[:8]
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()

    c.execute("""INSERT INTO handbooks
                 (id, client_id, base_template, intake_data, roster_data, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)""",
              (handbook_id, client_id, base_template, json.dumps(intake_data),
               json.dumps(roster_data), now))
    conn.commit()
    conn.close()
    return handbook_id

def save_handbook_md(handbook_id, md_content, is_final=False):
    """Save generated markdown and update client's last_handbook_date."""
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()

    c.execute("""UPDATE handbooks SET generated_md = ?, is_final = ? WHERE id = ?""",
              (md_content, 1 if is_final else 0, handbook_id))

    # Get client_id and update last_handbook_date
    c.execute("SELECT client_id FROM handbooks WHERE id = ?", (handbook_id,))
    client_id = c.fetchone()[0]
    c.execute("UPDATE clients SET last_handbook_date = ? WHERE id = ?", (now, client_id))

    conn.commit()
    conn.close()

def get_handbook(handbook_id):
    """Get handbook details."""
    conn = get_db()
    c = conn.cursor()
    c.execute("""SELECT id, client_id, base_template, intake_data, roster_data,
                        generated_md, created_at, is_final FROM handbooks WHERE id = ?""",
              (handbook_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        return None
    hb = dict(row)
    hb['intake_data'] = json.loads(hb['intake_data']) if hb['intake_data'] else {}
    hb['roster_data'] = json.loads(hb['roster_data']) if hb['roster_data'] else {}
    return hb

def save_handbook_file(handbook_id, file_type, file_path):
    """Record uploaded file."""
    from uuid import uuid4
    file_id = str(uuid4())[:8]
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()
    c.execute("""INSERT INTO handbook_files (id, handbook_id, file_type, file_path, uploaded_at)
                 VALUES (?, ?, ?, ?, ?)""", (file_id, handbook_id, file_type, file_path, now))
    conn.commit()
    conn.close()
