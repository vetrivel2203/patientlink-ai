"""SQLite database connection and schema initialization helpers."""

from pathlib import Path
import sqlite3
from config import Config


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    """Open a SQLite connection with row dictionary access enabled."""
    target = Path(db_path or Config.DATABASE_PATH)
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: str | None = None) -> None:
    """Initialize SQLite tables from schema.sql if they do not exist."""
    schema_path = Path(__file__).resolve().parent / "schema.sql"
    schema_sql = schema_path.read_text(encoding="utf-8")
    conn = get_connection(db_path)
    try:
        conn.executescript(schema_sql)
        conn.commit()
    finally:
        conn.close()
