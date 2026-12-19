import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const emptyVariant = { variant_name: 'Size', variant_value: '', price: '', unit: 'Piece', sku: '', is_available: 1 };
const token = () => sessionStorage.getItem('adminToken');

export default function ProductMediaManager() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState('');
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [imageForm, setImageForm] = useState({ image_url: '', alt_text: '', is_primary: false });
  const [variantForm, setVariantForm] = useState(emptyVariant);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API}${path}`, { ...options, headers: { ...(options.headers || {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.auth ? { Authorization: `Bearer ${token()}` } : {}) } });
    const data = await response.json().catch(() => ({}));
    if ([401,403].includes(response.status)) { sessionStorage.removeItem('adminToken'); sessionStorage.removeItem('adminUser'); navigate('/admin/login', { replace: true }); throw new Error('Please sign in again.'); }
    if (!response.ok) throw new Error(data.message || 'Request failed.');
    return data;
  }, [navigate]);

  useEffect(() => { request('/api/products').then(setProducts).catch(e => setError(e.message)); }, [request]);
  const current = useMemo(() => products.find(p => String(p.product_id) === selected), [products, selected]);

  async function loadDetails(id) {
    if (!id) return;
    setBusy(true);
    try {
      const [media, vars] = await Promise.all([request(`/api/products/${id}/media`), request(`/api/products/${id}/variants`)]);
      setImages(media); setVariants(vars); setError('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function addImage(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { await request(`/api/products/${selected}/media`, { method: 'POST', auth: true, body: JSON.stringify(imageForm) }); setImageForm({ image_url: '', alt_text: '', is_primary: false }); await loadDetails(selected); setMessage('Product image added.'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function addVariant(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    const editId = variantForm.variant_id;
    try {
      const path = `/api/products/${selected}/variants${editId ? "/" + editId : ""}`;
      const result = await request(path, { method: editId ? "PUT" : "POST", auth: true, body: JSON.stringify(variantForm) });
      setVariantForm(emptyVariant);
      await loadDetails(selected);
      setMessage(result.message);
    }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function remove(path) { if (busy || !window.confirm('Delete this catalogue entry?')) return; setBusy(true); try { await request(path, { method: 'DELETE', auth: true }); setVariantForm(emptyVariant); await loadDetails(selected); } catch (e) { setError(e.message); } finally { setBusy(false); } }

  return <main className="admin-product-page" style={{ maxWidth: 1120, margin: '0 auto', padding: '36px 20px' }}>
    <header className="admin-product-header"><div><p style={{ color: '#a98545', letterSpacing: 2, fontWeight: 700 }}>CATALOGUE STUDIO</p><h1>Product Gallery & Variants</h1><p>Manage product photographs, sizes, finishes and model options.</p></div><Link className="admin-back-button" to="/admin">Back to Dashboard</Link></header>
    <section className="admin-product-form-card" style={{ padding: 24, marginBottom: 22 }}>
      <label htmlFor="catalogue-product">Select a product</label>
      <select id="catalogue-product" value={selected} disabled={busy} onChange={e => {
        setImages([]); setVariants([]); setVariantForm(emptyVariant); setMessage(""); setError("");
        setImageForm({ image_url: "", alt_text: "", is_primary: false });
        setSelected(e.target.value); loadDetails(e.target.value);
      }} style={{ display: 'block', width: '100%', padding: 13, marginTop: 8 }}>
        <option value="">Choose from your product catalogue</option>{products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name} {p.brand ? `— ${p.brand}` : ''}</option>)}
      </select>
      {current && <p style={{ marginTop: 10 }}>Selected: <strong>{current.product_name}</strong> · {current.category_name || 'Uncategorised'} · ₹{Number(current.price).toFixed(2)} / {current.unit}</p>}
    </section>
    {error && <p role="alert" className="admin-form-error">{error}</p>}{message && <p role="status" className="admin-form-success">{message}</p>}
    {selected && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 22 }}>
      <section className="admin-product-form-card" style={{ padding: 24 }}><h2>Product image gallery</h2><p>Add hosted image URLs for alternate views, packaging and finishes.</p>
        <form onSubmit={addImage} className="admin-product-form"><label>Public image URL<input required type="url" value={imageForm.image_url} onChange={e => setImageForm({ ...imageForm, image_url: e.target.value })} placeholder="https://..." /></label><label>Image description<input value={imageForm.alt_text} onChange={e => setImageForm({ ...imageForm, alt_text: e.target.value })} placeholder="Front view / packaging" /></label><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={imageForm.is_primary} onChange={e => setImageForm({ ...imageForm, is_primary: e.target.checked })} /> Set as primary product image</label><button className="admin-submit-button" disabled={busy}>Add image</button></form>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12, marginTop: 20 }}>{images.map(img => <div key={img.image_id} style={{ border: '1px solid #e7e1d6', borderRadius: 12, padding: 10 }}><img src={img.image_url} alt={img.alt_text || current?.product_name} style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8 }} /><small>{img.alt_text || 'Product image'} {img.is_primary ? '· Primary' : ''}</small><button type="button" onClick={() => remove(`/api/products/${selected}/media/${img.image_id}`)}>Remove</button></div>)}</div>
      </section>
      <section className="admin-product-form-card" style={{ padding: 24 }}><h2>Size & model variants</h2><Link to="/admin/variant-inventory">Update variant stock →</Link><p>Examples: TMT 8 mm, Tile 600×600 mm, Door 7×3 ft, colour or finish.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '14px 0' }}><span style={{ width: '100%', fontSize: 13, color: '#66736b' }}>Quick TMT size presets (enter the correct price before saving):</span>{['8 mm','10 mm','12 mm','16 mm','20 mm'].map(size => <button key={size} type="button" onClick={() => setVariantForm(current => ({ ...current, variant_name: 'Diameter', variant_value: size, unit: 'Kg' }))} style={{ border: '1px solid #c5ad72', borderRadius: 20, padding: '7px 13px', background: variantForm.variant_value === size ? '#e8dfc7' : '#fff', cursor: 'pointer' }}>{size}</button>)}</div><form onSubmit={addVariant} className="admin-product-form"><label>Variant type<input value={variantForm.variant_name} onChange={e => setVariantForm({ ...variantForm, variant_name: e.target.value })} required placeholder="Size / Colour / Finish / Model" /></label><label>Variant value<input value={variantForm.variant_value} onChange={e => setVariantForm({ ...variantForm, variant_value: e.target.value })} required placeholder="12 mm / Ivory / Matte" /></label><label>Price (₹)<input type="number" min="0" step="0.01" required value={variantForm.price} onChange={e => setVariantForm({ ...variantForm, price: e.target.value })} /></label><label>Unit<input value={variantForm.unit} onChange={e => setVariantForm({ ...variantForm, unit: e.target.value })} /></label><label>SKU (optional)<input value={variantForm.sku} onChange={e => setVariantForm({ ...variantForm, sku: e.target.value })} /></label><label><input type="checkbox" checked={Number(variantForm.is_available) === 1} onChange={e => setVariantForm({ ...variantForm, is_available: Number(e.target.checked) })} /> Available for sale</label>
        <button className="admin-submit-button" disabled={busy}>{variantForm.variant_id ? "Save variant" : "Add variant"}</button>
        {variantForm.variant_id && <button type="button" onClick={() => setVariantForm(emptyVariant)}>Cancel edit</button>}</form>
        <div style={{ marginTop: 20 }}>{variants.map(v => <div key={v.variant_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '12px 0', borderBottom: '1px solid #eee' }}><span><strong>{v.variant_name}: {v.variant_value}</strong><br /><small>₹{Number(v.price).toFixed(2)} / {v.unit} {v.sku ? `· ${v.sku}` : ''}{Number(v.is_available) === 0 && " · Unavailable"}</small></span>
          <button type="button" disabled={busy} onClick={() => {setVariantForm(v); setError(""); setMessage("");}}>Edit</button><button type="button" disabled={busy} onClick={() => remove(`/api/products/${selected}/variants/${v.variant_id}`)}>Remove</button></div>)}</div>
      </section>
    </div>}
    {!selected && <section className="admin-product-form-card" style={{ padding: 30, textAlign: 'center' }}>Choose a product to manage its gallery and variants.</section>}
  </main>;
}
