# AIMonk Nested Tag Tree — Full Stack Solution

## Project Structure
```
├── frontend/          # React app (Vite)
│   ├── src/
│   │   └── App.jsx    # Main component (TagTreeApp.jsx contents go here)
│   ├── package.json
│   └── index.html
├── main.py            # FastAPI backend
├── requirements.txt
└── README.md
```

## Backend Setup (Python + FastAPI + SQLite)

```bash
# Create virtualenv (optional but recommended)
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API runs at http://localhost:8000

### Endpoints
| Method | URL            | Description              |
|--------|----------------|--------------------------|
| GET    | /trees         | Fetch all saved trees    |
| POST   | /trees         | Save new tree            |
| PUT    | /trees/{id}    | Update existing tree     |
| GET    | /trees/{id}    | Fetch single tree        |

---

## Frontend Setup (React + Vite)

```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
# Replace src/App.jsx with TagTreeApp.jsx contents
npm run dev
```

Frontend runs at http://localhost:5173

---

## Database Schema

```sql
CREATE TABLE trees (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    tree       TEXT    NOT NULL,   -- JSON blob of the full tree
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

The tree is stored as a JSON string. This is the simplest and most flexible
schema for a recursive tree structure — no joins needed, and the full hierarchy
is loaded in one query.

---

## Features Implemented

- [x] Recursive TagView component
- [x] Collapse/expand with v/> toggle
- [x] Editable data text fields
- [x] Add Child button (replaces data field with children array)
- [x] Export button (outputs clean JSON, strips internal fields)
- [x] POST to save / PUT to update existing tree
- [x] GET to load all saved trees on startup
- [x] Bonus: Click tag name to rename (press Enter to confirm)
