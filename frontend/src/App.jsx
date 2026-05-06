import { useState, useCallback } from "react";

// ── helpers ──────────────────────────────────────────────────────────────────

const makeId = () => Math.random().toString(36).slice(2, 9);

function serialize(node) {
  if (node.children) {
    return { name: node.name, children: node.children.map(serialize) };
  }
  return { name: node.name, data: node.data };
}

function attachIds(node) {
  const n = { ...node, _id: node._id ?? makeId() };
  if (n.children) n.children = n.children.map(attachIds);
  return n;
}

const API = "http://localhost:8000";

// ── TagView ───────────────────────────────────────────────────────────────────

function TagView({ node, onChange, depth = 0 }) {
  const [collapsed, setCollapsed] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(node.name);

  const indent = depth * 20;

  const handleChildChange = useCallback(
    (updatedChild) => {
      onChange({
        ...node,
        children: node.children.map((c) =>
          c._id === updatedChild._id ? updatedChild : c
        ),
      });
    },
    [node, onChange]
  );

  const handleDataChange = (e) => onChange({ ...node, data: e.target.value });

  const handleAddChild = () => {
    const newChild = attachIds({ name: "New Child", data: "Data" });
    if (node.children) {
      onChange({ ...node, children: [...node.children, newChild] });
    } else {
      const { data, ...rest } = node;
      onChange({ ...rest, children: [newChild] });
    }
  };

  const handleNameKeyDown = (e) => {
    if (e.key === "Enter") {
      onChange({ ...node, name: nameInput });
      setEditingName(false);
    }
  };

  return (
    <div style={{ marginLeft: indent, marginBottom: 4 }}>
      <div style={{ display:"flex", alignItems:"center", background:"#4fc3f7", padding:"4px 8px", borderRadius:4, gap:8 }}>
        <button onClick={() => setCollapsed(p=>!p)}
          style={{ width:28, height:24, cursor:"pointer", fontWeight:"bold", background:"#fff", border:"1px solid #aaa", borderRadius:3 }}>
          {collapsed ? ">" : "v"}
        </button>
        {editingName ? (
          <input autoFocus value={nameInput} onChange={e=>setNameInput(e.target.value)}
            onKeyDown={handleNameKeyDown} onBlur={()=>setEditingName(false)}
            style={{ flex:1, fontWeight:"bold", padding:"2px 6px", borderRadius:3 }} />
        ) : (
          <span onClick={()=>{setEditingName(true);setNameInput(node.name);}}
            style={{ flex:1, fontWeight:"bold", cursor:"text", userSelect:"none", color:"#003" }}>
            {node.name}
          </span>
        )}
        <button onClick={handleAddChild}
          style={{ padding:"3px 10px", cursor:"pointer", background:"#fff", border:"1px solid #aaa", borderRadius:3 }}>
          Add Child
        </button>
      </div>

      {!collapsed && (
        <div style={{ background:"#e1f5fe", padding:"4px 8px", borderRadius:"0 0 4px 4px" }}>
          {node.children ? (
            node.children.map(child => (
              <TagView key={child._id} node={child} onChange={handleChildChange} depth={depth+1} />
            ))
          ) : (
            <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 0" }}>
              <span style={{ fontWeight:"bold", color:"#555", minWidth:32 }}>Data</span>
              <input value={node.data ?? ""} onChange={handleDataChange}
                style={{ padding:"2px 6px", borderRadius:3, border:"1px solid #aaa", minWidth:200 }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── TreeContainer ─────────────────────────────────────────────────────────────

function TreeContainer({ tree, treeId, onSave }) {
  const [node, setNode] = useState(() => attachIds(tree));
  const [exportStr, setExportStr] = useState("");
  const [status, setStatus] = useState("");

  const handleExport = async () => {
    const data = serialize(node);
    setExportStr(JSON.stringify(data));

    try {
      if (treeId) {
        await fetch(`${API}/trees/${treeId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tree: data }),
        });
        setStatus("Updated in DB");
      } else {
        const res = await fetch(`${API}/trees`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tree: data }),
        });
        const json = await res.json();
        onSave && onSave(json.id);
        setStatus("Saved to DB");
      }
    } catch {
      setStatus("Backend unavailable - exported locally");
    }
  };

  return (
    <div style={{ border:"2px solid #4fc3f7", borderRadius:6, padding:12, marginBottom:24 }}>
      <TagView node={node} onChange={setNode} />
      <div style={{ marginTop:12, display:"flex", gap:10, alignItems:"center" }}>
        <button onClick={handleExport}
          style={{ padding:"6px 18px", background:"#e0e0e0", border:"1px solid #aaa", borderRadius:4, cursor:"pointer", fontWeight:"bold" }}>
          Export
        </button>
        {status && <span style={{ fontSize:13, color:"#444" }}>{status}</span>}
      </div>
      {exportStr && (
        <pre style={{ marginTop:10, background:"#f5f5f5", padding:10, borderRadius:4, fontSize:12, overflowX:"auto", border:"1px solid #ddd" }}>
          {exportStr}
        </pre>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

const DEFAULT_TREE = {
  name: "root",
  children: [
    {
      name: "child1",
      children: [
        { name: "child1-child1", data: "c1-c1 Hello" },
        { name: "child1-child2", data: "c1-c2 JS" },
      ],
    },
    { name: "child2", data: "c2 World" },
  ],
};

export default function App() {
  const [trees, setTrees] = useState([{ tree: DEFAULT_TREE, id: null }]);
  const [loadStatus, setLoadStatus] = useState("");

  const loadFromBackend = async () => {
    try {
      const res = await fetch(`${API}/trees`);
      const data = await res.json();
      if (data.length > 0) {
        setTrees(data.map(r => ({ tree: r.tree, id: r.id })));
        setLoadStatus(`Loaded ${data.length} tree(s) from DB`);
      }
    } catch {
      setLoadStatus("Backend not reachable - showing default tree");
    }
  };

  const handleSaved = (index, newId) => {
    setTrees(prev => prev.map((t, i) => i === index ? { ...t, id: newId } : t));
  };

  return (
    <div style={{ maxWidth:800, margin:"30px auto", fontFamily:"sans-serif", padding:"0 16px" }}>
      <h2 style={{ color:"#0288d1" }}>Nested Tag Tree</h2>
      <button onClick={loadFromBackend}
        style={{ marginBottom:16, padding:"5px 14px", cursor:"pointer", borderRadius:4 }}>
        Load from Backend
      </button>
      {loadStatus && <span style={{ marginLeft:10, fontSize:13 }}>{loadStatus}</span>}
      {trees.map((t, i) => (
        <TreeContainer key={i} tree={t.tree} treeId={t.id} onSave={newId => handleSaved(i, newId)} />
      ))}
    </div>
  );
}
