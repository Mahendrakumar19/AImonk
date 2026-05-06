# main.py - FastAPI backend for Nested Tag Tree
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3, json, os
from typing import Any

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "trees.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS trees (
                id   INTEGER PRIMARY KEY AUTOINCREMENT,
                tree TEXT    NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()


init_db()


# ── schemas ───────────────────────────────────────────────────────────────────

class TreePayload(BaseModel):
    tree: Any  # accepts any JSON structure


# ── endpoints ─────────────────────────────────────────────────────────────────

@app.get("/trees")
def get_trees():
    with get_db() as conn:
        rows = conn.execute("SELECT id, tree FROM trees ORDER BY id").fetchall()
    return [{"id": r["id"], "tree": json.loads(r["tree"])} for r in rows]


@app.post("/trees", status_code=201)
def create_tree(payload: TreePayload):
    tree_json = json.dumps(payload.tree)
    with get_db() as conn:
        cur = conn.execute("INSERT INTO trees (tree) VALUES (?)", (tree_json,))
        conn.commit()
        new_id = cur.lastrowid
    return {"id": new_id, "tree": payload.tree}


@app.put("/trees/{tree_id}")
def update_tree(tree_id: int, payload: TreePayload):
    tree_json = json.dumps(payload.tree)
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE trees SET tree=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
            (tree_json, tree_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Tree not found")
    return {"id": tree_id, "tree": payload.tree}


@app.get("/trees/{tree_id}")
def get_tree(tree_id: int):
    with get_db() as conn:
        row = conn.execute("SELECT id, tree FROM trees WHERE id=?", (tree_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Tree not found")
    return {"id": row["id"], "tree": json.loads(row["tree"])}
