import { useInitialLoad } from "../services/useInitialLoad";
import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const SETTINGS_KEY = "zamzam.billing.settings.v1";
const DEFAULT_SETTINGS = {
  legalName: "", tradeName: "Zam Zam Traders", gstin: "", address: "",
  city: "", state: "", stateCode: "", phone: "", email: "", bankDetails: "",
};
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function lineId(item) {
  return `${item.product_id}:${item.variant_id ?? "base"}`;
}

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function invoiceNumber(order) {
  const date = new Date(order.created_at || Date.now());
  const year = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  const fy = `${String(year).slice(-2)}-${String(year + 1).slice(-2)}`;
  return `ZZT/${fy}/${String(order.order_id).padStart(5, "0")}`;
}

export default function AdminBilling() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [settings, setSettings] = useState(() => {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; }
    catch { return DEFAULT_SETTINGS; }
  });
  const [itemMeta, setItemMeta] = useState({});
  const [placeState, setPlaceState] = useState("");
  const [placeStateCode, setPlaceStateCode] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [priceMode, setPriceMode] = useState("exclusive");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invoiceHistory, setInvoiceHistory] = useState([]);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [savedInvoiceNumber, setSavedInvoiceNumber] = useState("");

  const authHeaders = () => ({ Authorization: `Bearer ${sessionStorage.getItem("adminToken") || ""}` });
  const handleUnauthorized = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminUser");
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const loadOrders = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");
    if (!token) return handleUnauthorized();
    try {
      const response = await fetch(`${API_BASE}/api/orders`, { signal, headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) throw new Error(data.message || "Unable to load orders.");
      setOrders(Array.isArray(data) ? data.filter((order) => order.order_status !== "Cancelled") : []);
    } catch (err) {
      if (!signal?.aborted) setError(err.message || "Unable to connect to the orders service."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [handleUnauthorized]);

  useInitialLoad(loadOrders);

  const loadInvoiceHistory = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/api/invoices`, { signal, headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (response.status === 401) return handleUnauthorized();
      if (response.ok) setInvoiceHistory(Array.isArray(data) ? data : []);
      else if (response.status !== 404) setError(data.message || "Unable to load invoice history.");
    } catch { if (!signal?.aborted) setError("Unable to connect to invoice history."); }
  }, [handleUnauthorized]);

  useInitialLoad(loadInvoiceHistory);

  async function selectOrder(order) {
    setDetailsLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API_BASE}/api/orders/${order.order_id}`, { headers: authHeaders() });
      const data = await response.json();
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) throw new Error(data.message || "Unable to load order details.");
      setSelectedOrder(data);
      setItemMeta(Object.fromEntries((data.items || []).map((item) => [lineId(item), { hsn: "", rate: "" }])));
      setPlaceState(""); setPlaceStateCode(""); setCustomerGstin(""); setPriceMode("exclusive"); setSavedInvoiceNumber("");
    } catch (err) { setError(err.message || "Unable to load this order."); }
    finally { setDetailsLoading(false); }
  }

  function updateSetting(key, value) { setSettings((current) => ({ ...current, [key]: value })); }
  function saveSettings(event) {
    event.preventDefault();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setNotice("Business profile saved in this browser. Add the same verified details on each admin device you use.");
  }
  function updateItem(productId, key, value) {
    setItemMeta((current) => ({ ...current, [productId]: { ...(current[productId] || {}), [key]: value } }));
  }

  const isInterState = Boolean(settings.stateCode && placeStateCode && settings.stateCode !== placeStateCode);
  const calculatedItems = useMemo(() => (selectedOrder?.items || []).map((item) => {
    const meta = itemMeta[lineId(item)] || {};
    const rate = Number(meta.rate);
    const validRate = meta.rate !== "" && Number.isFinite(rate) && rate >= 0 && rate <= 100;
    const gross = Number(item.quantity) * Number(item.price);
    const taxable = validRate && priceMode === "inclusive" ? gross / (1 + rate / 100) : gross;
    const tax = validRate ? taxable * rate / 100 : 0;
    return { ...item, hsn: meta.hsn || "", rate, validRate, gross, taxable, tax, lineTotal: priceMode === "inclusive" ? gross : taxable + tax };
  }), [selectedOrder, itemMeta, priceMode]);
  const totals = useMemo(() => calculatedItems.reduce((acc, item) => ({
    taxable: acc.taxable + item.taxable,
    tax: acc.tax + item.tax,
    total: acc.total + item.lineTotal,
    cgst: acc.cgst + (isInterState ? 0 : item.tax / 2),
    sgst: acc.sgst + (isInterState ? 0 : item.tax / 2),
    igst: acc.igst + (isInterState ? item.tax : 0),
    ready: acc.ready && item.validRate && Boolean(item.hsn),
  }), { taxable: 0, tax: 0, total: 0, cgst: 0, sgst: 0, igst: 0, ready: calculatedItems.length > 0 }), [calculatedItems, isInterState]);
  const profileReady = Boolean(settings.legalName.trim() && GSTIN_PATTERN.test(settings.gstin.trim().toUpperCase()) && settings.address.trim() && settings.state.trim() && /^\d{2}$/.test(settings.stateCode.trim()));
  const supplyReady = Boolean(placeState.trim() && /^\d{2}$/.test(placeStateCode.trim()));
  const customerGstinValid = !customerGstin.trim() || GSTIN_PATTERN.test(customerGstin.trim().toUpperCase());
  const invoiceAlreadyExists = Boolean(selectedOrder && invoiceHistory.some((invoice) => Number(invoice.order_id) === Number(selectedOrder.order_id)));
  const invoiceReady = Boolean(selectedOrder && !detailsLoading && !invoiceAlreadyExists && profileReady && supplyReady && totals.ready && customerGstinValid);
  const filteredOrders = orders.filter((order) => `${order.order_id} ${order.customer_name} ${order.phone}`.toLowerCase().includes(search.toLowerCase().trim()));

  async function printInvoice() {
    if (!invoiceReady || !selectedOrder) {
      setError("Complete the supplier profile, place of supply, HSN codes and applicable GST rates before issuing the tax invoice.");
      return;
    }
    setError("");
    setSavingInvoice(true);
    try {
      const token = sessionStorage.getItem("adminToken");
      const payload = {
        invoice_number: invoiceNumber(selectedOrder),
        order_id: selectedOrder.order_id,
        customer_name: selectedOrder.customer_name,
        customer_phone: selectedOrder.phone,
        invoice_total: Number(totals.total.toFixed(2)),

        snapshot: {
          supplier: settings, customer: { name: selectedOrder.customer_name, phone: selectedOrder.phone, address: selectedOrder.delivery_address, gstin: customerGstin },
          order: { order_id: selectedOrder.order_id, created_at: selectedOrder.created_at },
          placeOfSupply: { state: placeState, stateCode: placeStateCode }, priceMode,
          items: calculatedItems.map((item) => ({ product_id: item.product_id, variant_id: item.variant_id, variant_name: item.variant_name, variant_value: item.variant_value, product_name: item.product_name, brand: item.brand, unit: item.unit, quantity: item.quantity, price: item.price, hsn: item.hsn, gstRate: item.rate, taxable: Number(item.taxable.toFixed(2)), tax: Number(item.tax.toFixed(2)), lineTotal: Number(item.lineTotal.toFixed(2)) })),
          totals: { taxable: Number(totals.taxable.toFixed(2)), tax: Number(totals.tax.toFixed(2)), cgst: Number(totals.cgst.toFixed(2)), sgst: Number(totals.sgst.toFixed(2)), igst: Number(totals.igst.toFixed(2)), total: Number(totals.total.toFixed(2)) },
        },
      };
      const response = await fetch(`${API_BASE}/api/invoices`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token || ""}` }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (response.status === 401) return handleUnauthorized();
      if (!response.ok) throw new Error(data.message || "Unable to save invoice.");
      if (data.already_exists) {
        await loadInvoiceHistory();
        setNotice("This order already has a saved invoice. The new draft was not issued.");
        return;
      }
      setSavedInvoiceNumber(payload.invoice_number);
      setNotice(`Invoice ${payload.invoice_number} saved to invoice history.`);
      await loadInvoiceHistory();
      window.print();
    } catch (err) {
      setError(err.message || "Invoice could not be saved. Apply the invoices database migration, then retry.");
    } finally { setSavingInvoice(false); }
  }

  return (
    <main className="zz-billing-page">
      <div className="zz-billing-screen">
        <header className="zz-billing-header">
          <div><span className="zz-billing-kicker">FINANCE WORKSPACE</span><h1>Billing & GST invoices</h1><p>Create a printable invoice from an existing customer order.</p></div>
          <div className="zz-billing-actions"><Link to="/admin" className="zz-billing-secondary">Dashboard</Link><button onClick={() => { setLoading(true); setError(""); loadOrders(); }} disabled={loading} className="zz-billing-primary">{loading ? "Refreshing…" : "Refresh orders"}</button></div>
        </header>
        {error && <div className="zz-billing-alert" role="alert">{error}</div>}
        {notice && <div className="zz-billing-notice" role="status">{notice}</div>}

        <section className="zz-billing-card">
          <div className="zz-billing-card-heading"><div><span className="zz-billing-kicker">STEP 01</span><h2>Registered business profile</h2><p>Enter the exact details shown on your GST registration certificate.</p></div><span className={profileReady ? "zz-billing-status ready" : "zz-billing-status"}>{profileReady ? "Profile complete" : "Setup required"}</span></div>
          <form className="zz-billing-form-grid" onSubmit={saveSettings}>
            <label>Legal business name<input value={settings.legalName} onChange={(e) => updateSetting("legalName", e.target.value)} placeholder="Name as per GST certificate" required /></label>
            <label>Trade name<input value={settings.tradeName} onChange={(e) => updateSetting("tradeName", e.target.value)} placeholder="Zam Zam Traders" /></label>
            <label>GSTIN<input value={settings.gstin} onChange={(e) => updateSetting("gstin", e.target.value.toUpperCase())} maxLength={15} placeholder="15-character GSTIN" required /></label>
            <label>Phone<input value={settings.phone} onChange={(e) => updateSetting("phone", e.target.value)} placeholder="Business phone" /></label>
            <label className="wide">Registered address<textarea value={settings.address} onChange={(e) => updateSetting("address", e.target.value)} rows="2" placeholder="Full registered address" required /></label>
            <label>City / District<input value={settings.city} onChange={(e) => updateSetting("city", e.target.value)} placeholder="City" /></label>
            <label>State<input value={settings.state} onChange={(e) => updateSetting("state", e.target.value)} placeholder="e.g. Tamil Nadu" required /></label>
            <label>GST state code<input value={settings.stateCode} onChange={(e) => updateSetting("stateCode", e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="2 digits" maxLength={2} required /></label>
            <label>Email<input type="email" value={settings.email} onChange={(e) => updateSetting("email", e.target.value)} placeholder="Business email (optional)" /></label>
            <label className="wide">Bank / UPI payment details (optional)<input value={settings.bankDetails} onChange={(e) => updateSetting("bankDetails", e.target.value)} placeholder="Bank name, account details or UPI ID" /></label>
            <div className="zz-billing-form-footer"><small>Profile is saved locally in this browser only. No credentials are stored here.</small><button className="zz-billing-primary" type="submit">Save business profile</button></div>
          </form>
        </section>

        <div className="zz-billing-workspace">
          <section className="zz-billing-card zz-billing-orders">
            <div className="zz-billing-card-heading"><div><span className="zz-billing-kicker">STEP 02</span><h2>Select an order</h2><p>Cancelled orders are excluded from invoice creation.</p></div><span className="zz-billing-count">{filteredOrders.length} orders</span></div>
            <input className="zz-billing-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, customer or phone…" />
            {loading ? <p className="zz-billing-empty">Loading orders…</p> : filteredOrders.length === 0 ? <p className="zz-billing-empty">No eligible orders found.</p> : <div className="zz-billing-order-list">{filteredOrders.map((order) => <button key={order.order_id} className={`zz-billing-order ${selectedOrder?.order_id === order.order_id ? "active" : ""}`} disabled={detailsLoading || savingInvoice} onClick={() => selectOrder(order)}><span><strong>Order #{order.order_id}</strong><small>{order.customer_name} · {dateLabel(order.created_at)}</small></span><span><b>{money(order.total_amount)}</b><small>{invoiceHistory.some((invoice) => Number(invoice.order_id) === Number(order.order_id)) ? "Invoiced" : order.order_status}</small></span></button>)}</div>}
          </section>
          <section className="zz-billing-card zz-billing-tax-setup">
            <div className="zz-billing-card-heading"><div><span className="zz-billing-kicker">STEP 03</span><h2>Tax details</h2><p>Use each product's correct HSN and GST rate from your tax records.</p></div></div>
            {!selectedOrder ? <p className="zz-billing-empty">Select an order to configure its tax details.</p> : <>
              <label>Customer GSTIN (optional)<input value={customerGstin} onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())} maxLength={15} placeholder="Customer GSTIN, if applicable" /></label>
              <div className="zz-billing-two-fields"><label>Place of supply – State<input value={placeState} onChange={(e) => setPlaceState(e.target.value)} placeholder="Customer state" /></label><label>State code<input value={placeStateCode} onChange={(e) => setPlaceStateCode(e.target.value.replace(/\D/g, "").slice(0, 2))} maxLength={2} placeholder="2 digits" /></label></div>
              <label>Product price basis<select value={priceMode} onChange={(e) => setPriceMode(e.target.value)}><option value="exclusive">Prices are before GST (exclusive)</option><option value="inclusive">Prices already include GST (inclusive)</option></select></label>
              <div className="zz-billing-tax-list">{calculatedItems.map((item) => <div className="zz-billing-tax-row" key={lineId(item)}><div><strong>{item.product_name} {item.variant_value}</strong><small>{item.quantity} × {money(item.price)}</small></div><label>HSN/SAC<input value={item.hsn} onChange={(e) => updateItem(lineId(item), "hsn", e.target.value)} placeholder="HSN" /></label><label>GST %<input type="number" min="0" max="100" step="0.01" value={itemMeta[lineId(item)]?.rate ?? ""} onChange={(e) => updateItem(lineId(item), "rate", e.target.value)} placeholder="Rate %" /></label></div>)}</div>
              <div className="zz-billing-tax-summary"><span>Taxable value <b>{money(totals.taxable)}</b></span><span>Estimated GST <b>{money(totals.tax)}</b></span><span>Invoice total <b>{money(totals.total)}</b></span></div>
              {invoiceAlreadyExists && <p className="zz-billing-alert" role="status">An invoice has already been saved for this order. Issued invoice records are locked to prevent accidental duplicate or changed invoices.</p>}
              <p className="zz-billing-caution">Tax rates and HSN/SAC are not inferred. Confirm them against your accountant's records before issuing an invoice. If you enter a customer GSTIN, it must have a valid 15-character GSTIN format.</p>
            </>}
          </section>
        </div>
        <div className="zz-billing-bottom"><p>Invoice details are saved as an immutable snapshot in TiDB before the print dialog opens. One invoice record is allowed per order. Verify statutory details before issuing.</p><button className="zz-billing-primary" disabled={!invoiceReady || savingInvoice} onClick={printInvoice}>{savingInvoice ? "Saving invoice…" : invoiceAlreadyExists ? "Already invoiced" : "Save & Print GST invoice"}</button></div>
        <section className="zz-billing-card zz-invoice-history">
          <div className="zz-billing-card-heading"><div><span className="zz-billing-kicker">RECORDS</span><h2>Invoice history</h2><p>Latest saved invoices from your TiDB database.</p></div><button className="zz-billing-secondary" onClick={() => loadInvoiceHistory()}>Refresh history</button></div>
          {invoiceHistory.length === 0 ? <p className="zz-billing-empty">No saved invoices yet. Save and print a completed invoice to create the first record.</p> : <div className="zz-invoice-history-table-wrap"><table className="zz-invoice-history-table"><thead><tr><th>Invoice</th><th>Order</th><th>Customer</th><th>Date</th><th>Total</th></tr></thead><tbody>{invoiceHistory.map((invoice) => <tr key={invoice.invoice_id}><td>{invoice.invoice_number}</td><td>#{invoice.order_id}</td><td>{invoice.customer_name}</td><td>{dateLabel(invoice.invoice_date)}</td><td>{money(invoice.invoice_total)}</td></tr>)}</tbody></table></div>}
        </section>
      </div>

      {selectedOrder && <section className="zz-invoice-sheet" aria-label="Invoice preview">
        <div className="zz-invoice-topline"><span>TAX INVOICE</span><span>ORIGINAL FOR RECIPIENT</span></div>
        <header className="zz-invoice-brand"><div><div className="zz-invoice-monogram">ZZ</div><div><h1>{settings.tradeName || "Zam Zam Traders"}</h1><p>{settings.legalName || "Registered legal name not configured"}</p></div></div><div className="zz-invoice-title"><strong>TAX INVOICE</strong><span>{invoiceNumber(selectedOrder)}</span>{savedInvoiceNumber && <small>Saved in invoice history</small>}<small>Order date: {dateLabel(selectedOrder.created_at)}</small></div></header>
        <div className="zz-invoice-parties"><div><span>SUPPLIER</span><strong>{settings.legalName || "Business legal name required"}</strong><p>{settings.address || "Registered address required"}{settings.city ? `, ${settings.city}` : ""}{settings.state ? `, ${settings.state}` : ""}</p><p>GSTIN: {settings.gstin || "Not configured"}</p><p>Phone: {settings.phone || "—"} · Email: {settings.email || "—"}</p></div><div><span>BILL TO</span><strong>{selectedOrder.customer_name}</strong><p>{selectedOrder.delivery_address}</p><p>Phone: {selectedOrder.phone}</p><p>GSTIN: {customerGstin || "Unregistered / not provided"}</p><p>Place of supply: {placeState || "Not configured"} ({placeStateCode || "—"})</p></div></div>
        <div className="zz-invoice-meta"><span>Order reference <b>#{selectedOrder.order_id}</b></span><span>Order status <b>{selectedOrder.order_status}</b></span><span>Payment status <b>Not recorded in order data</b></span></div>
        <table className="zz-invoice-table"><thead><tr><th>#</th><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th>Taxable value</th><th>GST</th><th>Amount</th></tr></thead><tbody>{calculatedItems.map((item, index) => <tr key={lineId(item)}><td>{index + 1}</td><td><strong>{item.product_name} {item.variant_value}</strong><small>{item.brand || ""} {item.unit ? `· ${item.unit}` : ""}</small></td><td>{item.hsn || "—"}</td><td>{item.quantity}</td><td>{money(item.price)}</td><td>{money(item.taxable)}</td><td>{item.validRate ? `${item.rate}%` : "Not set"}</td><td>{money(item.lineTotal)}</td></tr>)}</tbody></table>
        <div className="zz-invoice-totals"><div><span>Taxable value</span><b>{money(totals.taxable)}</b>{isInterState ? <><span>IGST</span><b>{money(totals.igst)}</b></> : <><span>CGST</span><b>{money(totals.cgst)}</b><span>SGST</span><b>{money(totals.sgst)}</b></>}<span className="grand">Grand total</span><b className="grand">{money(totals.total)}</b></div></div>
        <div className="zz-invoice-foot"><div><strong>Payment details</strong><p>{settings.bankDetails || "Payment details can be added in the business profile."}</p><p>Thank you for your business.</p></div><div className="zz-invoice-sign"><span>For {settings.tradeName || "Zam Zam Traders"}</span><strong>Authorised Signatory</strong></div></div>
        <footer className="zz-invoice-disclaimer">This invoice preview is generated from the selected order. Verify supplier/customer details, HSN/SAC, GST rates, place of supply, tax treatment and statutory invoice particulars before issuing. It is not a substitute for professional GST compliance review.</footer>
        <div className="zz-invoice-print-actions"><button type="button" onClick={printInvoice} disabled={!invoiceReady}>Print / Save as PDF</button><button type="button" onClick={() => setSelectedOrder(null)}>Close preview</button></div>
      </section>}
    </main>
  );
}
