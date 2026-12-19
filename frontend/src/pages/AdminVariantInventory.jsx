import { useInitialLoad } from "../services/useInitialLoad";
import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function AdminVariantInventory() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const token = sessionStorage.getItem("adminToken");

  const load = useCallback(async (signal) => {
    try {
      if (!token) { navigate("/admin/login", { replace: true }); return; }
      const response = await fetch(`${API}/api/inventory/variants`, { signal, headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => []);
      if ([401,403].includes(response.status)) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
        return;
      }
      if (!response.ok) throw new Error(data.message || "Unable to load variant stock.");
      setRows(data);
      setDrafts(Object.fromEntries(data.map((row) => [row.variant_id, { quantity: String(row.quantity ?? 0), reorder_level: String(row.reorder_level ?? 0) }])));
    } catch (e) { if (signal?.aborted) return; setError(e.message); } finally { if (!signal?.aborted) setLoading(false); }
  }, [token, navigate]);

  useInitialLoad(load);

  const filtered = useMemo(() => rows.filter((row) => `${row.product_name} ${row.brand || ""} ${row.variant_name} ${row.variant_value} ${row.sku || ""}`.toLowerCase().includes(search.toLowerCase())), [rows, search]);

  async function save(row) {
    const draft = drafts[row.variant_id] || {};
    const quantity = Number(draft.quantity), reorder_level = Number(draft.reorder_level);
    if (!draft.quantity?.trim() || !draft.reorder_level?.trim() || !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(reorder_level) || reorder_level < 0) return setError("Stock and reorder level must be valid non-negative numbers.");
    setSaving(String(row.variant_id)); setError(""); setSuccess("");
    try {
      const response = await fetch(`${API}/api/inventory/variants/${row.variant_id}`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ quantity, reorder_level }) });
      const result = await response.json().catch(() => ({}));
      if ([401,403].includes(response.status)) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
        return;
      }
      if (!response.ok) throw new Error(result.message || "Unable to save stock.");
      setSuccess(`${row.product_name} · ${row.variant_value} stock updated.`);
      await load();
    } catch (e) { setError(e.message); } finally { setSaving(""); }
  }

  return <main className="admin-page" style={{ maxWidth: 1180, margin: "0 auto", padding: "32px 20px" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 24 }}><div><p className="admin-eyebrow">INVENTORY CONTROL</p><h1>Variant inventory</h1><p>Manage stock independently for every size, grade and model.</p></div><Link to="/admin/inventory">← Base product inventory</Link></div>
    <input aria-label="Search variants" placeholder="Search product, brand, size or SKU" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: "100%", maxWidth: 420, padding: 12, marginBottom: 18, border: "1px solid #d9dfd8", borderRadius: 10 }} />
    {error && <p role="alert" style={{ color: "#a12626", padding: 12, background: "#fff1f0", borderRadius: 8 }}>{error}</p>}{success && <p role="status" style={{ color: "#17613d", padding: 12, background: "#edf8f0", borderRadius: 8 }}>{success}</p>}
    {loading ? <p>Loading variant stock…</p> : !filtered.length ? <p>No variants found. Add models and sizes from Admin → Product gallery & variants.</p> : <div style={{ overflowX: "auto", background: "white", border: "1px solid #e7e9e3", borderRadius: 14 }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}><thead><tr>{["Product / Brand", "Variant", "SKU", "Price", "Available stock", "Reorder level", "Action"].map((h) => <th key={h} style={{ textAlign: "left", padding: 14, background: "#f5f6f1", color: "#42534a", fontSize: 12 }}>{h}</th>)}</tr></thead><tbody>{filtered.map((row) => <tr key={row.variant_id} style={{ borderTop: "1px solid #edf0eb" }}><td style={{ padding: 14 }}><strong>{row.product_name}</strong><br/><small>{row.brand || "—"}</small></td><td style={{ padding: 14 }}>{row.variant_name}: <strong>{row.variant_value}</strong></td><td style={{ padding: 14 }}>{row.sku || "—"}</td><td style={{ padding: 14 }}>₹{Number(row.price).toLocaleString("en-IN")} / {row.unit}</td><td style={{ padding: 14 }}><input type="number" min="0" step="0.01" value={drafts[row.variant_id]?.quantity ?? "0"} onChange={(e) => setDrafts((d) => ({ ...d, [row.variant_id]: { ...d[row.variant_id], quantity: e.target.value } }))} style={{ width: 100, padding: 8 }} /></td><td style={{ padding: 14 }}><input type="number" min="0" step="0.01" value={drafts[row.variant_id]?.reorder_level ?? "0"} onChange={(e) => setDrafts((d) => ({ ...d, [row.variant_id]: { ...d[row.variant_id], reorder_level: e.target.value } }))} style={{ width: 100, padding: 8 }} /></td><td style={{ padding: 14 }}><button type="button" disabled={saving === String(row.variant_id)} onClick={() => save(row)}>{saving === String(row.variant_id) ? "Saving…" : "Save stock"}</button></td></tr>)}</tbody></table></div>}
  </main>;
}
