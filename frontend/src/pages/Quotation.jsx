import { useEffect, useMemo, useState } from "react";
import { getProducts } from "../services/productService";
import "./Quotation.css";

const WHATSAPP_NUMBERS = [
  { label: "WhatsApp 1", number: "919944263946" },
  { label: "WhatsApp 2", number: "919500487920" },
];

const SHOP = {
  name: "ZAM ZAM TRADERS",
  address: "Thuvarankurichy, Trichy Service Road, Tamil Nadu",
  phone1: "9944263946",
  phone2: "9500487920",
  logo: "/images/zamzam-logo.png",
};

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function Quotation() {
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedQuotation, setSavedQuotation] = useState(null);

  const [quotationNumber] = useState(() => {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(1000 + Math.random() * 9000);

    return `ZZT-Q-${timestamp}-${random}`;
  });

  const [quotationDate] = useState(() =>
    new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })
  );

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts();

        const productList = Array.isArray(data)
          ? data
          : data?.products || [];

        setProducts(productList.filter(p => Number(p.is_available) === 1).flatMap(product => {
          if (!product.variants?.length) return [{ ...product, optionId: String(product.product_id) }];
          return product.variants.filter(v => Number(v.is_available) === 1).map(v => ({
            ...product, optionId: `${product.product_id}:${v.variant_id}`, variant_id: v.variant_id,
            product_name: `${product.product_name} · ${v.variant_value}`, price: v.price, unit: v.unit,
          }));
        }));
      } catch (err) {
        console.error("Error loading products:", err);
        setError("Unable to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const selectedProducts = useMemo(() => {
    return items
      .map((item) => {
        const product = products.find(
          (entry) =>
            String(entry.optionId) === String(item.productId)
        );

        if (!product) return null;

        const quantity = Math.max(1, Number(item.quantity) || 1);
        const price = Number(product.price) || 0;

        return {
          ...product,
          quantity,
          price,
          subtotal: Number((quantity * price).toFixed(2)),
        };
      })
      .filter(Boolean);
  }, [items, products]);

  const estimatedTotal = selectedProducts.reduce(
    (total, product) => total + product.subtotal,
    0
  );

  function updateCustomer(field, value) {
    setCustomer((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSavedQuotation(null);
  }

  function addProduct() {
    const availableProduct = products.find(
      (product) =>
        !items.some(
          (item) =>
            String(item.productId) === String(product.optionId)
        )
    );

    if (!availableProduct) {
      alert("All available products have already been added.");
      return;
    }

    setItems((previous) => [
      ...previous,
      {
        productId: availableProduct.optionId,
        quantity: 1,
      },
    ]);

    setSavedQuotation(null);
  }

  function updateItem(index, field, value) {
    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );

    setSavedQuotation(null);
  }

  function removeItem(index) {
    setItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );

    setSavedQuotation(null);
  }

  function validateQuotation(requireCustomer = true) {
    if (requireCustomer && !customer.name.trim()) {
      alert("Please enter the customer name.");
      return false;
    }

    if (requireCustomer && !customer.phone.trim()) {
      alert("Please enter the customer phone number.");
      return false;
    }

    if (
      requireCustomer &&
      !/^[0-9+\-\s()]{7,20}$/.test(customer.phone.trim())
    ) {
      alert("Please enter a valid phone number.");
      return false;
    }

    if (selectedProducts.length === 0) {
      alert("Please add at least one product.");
      return false;
    }

    if (
      items.some(
        (item) =>
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) < 1
      )
    ) {
      alert("Product quantities must be whole numbers greater than zero.");
      return false;
    }

    return true;
  }

  async function saveQuotationRequest() {
    if (saving || !validateQuotation()) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/quotations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customer_name: customer.name.trim(),
            customer_phone: customer.phone.trim(),
            customer_address: customer.address.trim(),
            items: selectedProducts.map((product) => ({
              product_id: product.product_id,
              variant_id: product.variant_id ?? null,
              quantity: product.quantity,
            })),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save the quotation request."
        );
      }

      setSavedQuotation(data.quotation);

      alert(
        `Quotation request saved successfully!\nQuotation Number: ${
          data.quotation?.quotation_number || quotationNumber
        }`
      );
    } catch (err) {
      console.error("Saving quotation failed:", err);

      setError(
        err.message ||
          "Unable to save the quotation. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function buildQuotationMessage() {
    const referenceNumber =
      savedQuotation?.quotation_number || quotationNumber;

    const lines = [
      `*${SHOP.name}*`,
      "*QUOTATION REQUEST*",
      "",
      `Quotation No: ${referenceNumber}`,
      `Date: ${quotationDate}`,
      "",
      `Customer: ${customer.name.trim()}`,
      `Phone: ${customer.phone.trim()}`,
      `Address: ${customer.address.trim() || "Not provided"}`,
      "",
      "*PRODUCT DETAILS*",
      "",
    ];

    selectedProducts.forEach((product, index) => {
      lines.push(
        `${index + 1}. ${product.product_name}`,
        `Brand: ${product.brand || "Not specified"}`,
        `Quantity: ${product.quantity} ${product.unit || "units"}`,
        `Listed price: ${formatCurrency(product.price)}`,
        `Estimated subtotal: ${formatCurrency(product.subtotal)}`,
        ""
      );
    });

    lines.push(
      `*Estimated total: ${formatCurrency(estimatedTotal)}*`,
      "",
      "Please confirm final pricing, stock availability, taxes, and delivery charges.",
      "",
      SHOP.name,
      SHOP.address
    );

    return lines.join("\n");
  }

  async function requestQuotation(number) {
    if (!validateQuotation()) return;

    // Save the request before opening WhatsApp if it hasn't been saved.
    if (!savedQuotation) {
      alert(
        'Please click "Save Quotation Request" first. After saving, you can send it through WhatsApp.'
      );
      return;
    }

    const message = buildQuotationMessage();

    const url = `https://wa.me/${number}?text=${encodeURIComponent(
      message
    )}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  function printQuotation() {
    if (!validateQuotation(false)) return;

    window.print();
  }

  return (
    <main className="quotation-page">
      {/* PAGE HEADER */}

      <section className="quotation-header no-print">
        <p className="quotation-eyebrow">{SHOP.name}</p>

        <h1>Quotation Generator</h1>

        <p>
          Select building materials, enter quantities, and generate
          a professional quotation for your requirements.
        </p>
      </section>

      {error && (
        <div className="quotation-error no-print" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="quotation-message">Loading products...</div>
      ) : (
        <>
          {/* CUSTOMER DETAILS */}

          <section className="quotation-card no-print">
            <h2>Customer Details</h2>

            <div className="quotation-customer-grid">
              <label>
                Customer Name *
                <input
                  type="text"
                  value={customer.name}
                  onChange={(event) =>
                    updateCustomer("name", event.target.value)
                  }
                  placeholder="Enter customer name"
                  required
                />
              </label>

              <label>
                Phone Number *
                <input
                  type="tel"
                  value={customer.phone}
                  onChange={(event) =>
                    updateCustomer("phone", event.target.value)
                  }
                  placeholder="Enter phone number"
                  required
                />
              </label>

              <label className="quotation-address">
                Delivery Address
                <textarea
                  value={customer.address}
                  onChange={(event) =>
                    updateCustomer("address", event.target.value)
                  }
                  placeholder="Enter delivery address"
                  rows={3}
                />
              </label>
            </div>
          </section>

          {/* PRODUCT SELECTION */}

          <section className="quotation-card no-print">
            <div className="quotation-section-heading">
              <div>
                <h2>Select Products</h2>
                <p>Add building materials to your quotation.</p>
              </div>

              <button
                type="button"
                className="quotation-add-button"
                onClick={addProduct}
                disabled={products.length === 0}
              >
                + Add Product
              </button>
            </div>

            {products.length === 0 ? (
              <p className="quotation-message">
                No products are currently available.
              </p>
            ) : items.length === 0 ? (
              <div className="quotation-empty">
                <p>No products added yet.</p>
                <p>Click Add Product to begin.</p>
              </div>
            ) : (
              <div className="quotation-table-wrapper">
                <table className="quotation-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Brand</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Subtotal</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item, index) => {
                      const product = products.find(
                        (entry) =>
                          String(entry.optionId) ===
                          String(item.productId)
                      );

                      if (!product) return null;

                      const quantity = Math.max(
                        1,
                        Number(item.quantity) || 1
                      );

                      const price = Number(product.price) || 0;

                      return (
                        <tr key={`${item.productId}-${index}`}>
                          <td>
                            <select
                              value={item.productId}
                              aria-label={`Product ${index + 1}`}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "productId",
                                  event.target.value
                                )
                              }
                            >
                              {products.map((option) => {
                                const alreadySelected = items.some(
                                  (selectedItem, selectedIndex) =>
                                    selectedIndex !== index &&
                                    String(selectedItem.productId) ===
                                      String(option.optionId)
                                );

                                return (
                                  <option
                                    key={option.optionId}
                                    value={option.optionId}
                                    disabled={alreadySelected}
                                  >
                                    {option.product_name}
                                  </option>
                                );
                              })}
                            </select>
                          </td>

                          <td>{product.brand || "—"}</td>

                          <td>
                            <input
                              className="quotation-quantity"
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              aria-label={`Quantity for ${product.product_name}`}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "quantity",
                                  event.target.value
                                )
                              }
                              onBlur={() => {
                                if (
                                  !item.quantity ||
                                  Number(item.quantity) < 1
                                ) {
                                  updateItem(index, "quantity", 1);
                                }
                              }}
                            />
                          </td>

                          <td>{formatCurrency(price)}</td>

                          <td>{formatCurrency(price * quantity)}</td>

                          <td>
                            <button
                              type="button"
                              className="quotation-remove-button"
                              onClick={() => removeItem(index)}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* PROFESSIONAL QUOTATION DOCUMENT */}

          <section
            className="quotation-document"
            id="quotation-document"
          >
            <header className="quotation-document-header">
              <div className="quotation-shop-brand">
                <img
                  src={SHOP.logo}
                  alt="Zam Zam Traders Logo"
                  className="quotation-document-logo"
                />

                <div>
                  <h2>{SHOP.name}</h2>
                  <p>Building Materials & Hardware</p>
                  <p>{SHOP.address}</p>
                  <p>
                    Contact: {SHOP.phone1} | {SHOP.phone2}
                  </p>
                </div>
              </div>

              <div className="quotation-document-title">
                <h2>QUOTATION</h2>

                <p>
                  <strong>No:</strong>{" "}
                  {savedQuotation?.quotation_number || quotationNumber}
                </p>

                <p>
                  <strong>Date:</strong> {quotationDate}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {savedQuotation?.status || "Draft"}
                </p>
              </div>
            </header>

            <div className="quotation-document-divider" />

            <section className="quotation-bill-to">
              <h3>QUOTATION FOR</h3>

              <p>
                <strong>Customer:</strong>{" "}
                {customer.name.trim() || "Not provided"}
              </p>

              <p>
                <strong>Phone:</strong>{" "}
                {customer.phone.trim() || "Not provided"}
              </p>

              <p>
                <strong>Address:</strong>{" "}
                {customer.address.trim() || "Not provided"}
              </p>
            </section>

            <div className="quotation-table-wrapper">
              <table className="quotation-table quotation-document-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Product</th>
                    <th>Brand</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="quotation-document-empty">
                        Add products to preview your quotation.
                      </td>
                    </tr>
                  ) : (
                    selectedProducts.map((product, index) => (
                      <tr key={product.optionId}>
                        <td>{index + 1}</td>
                        <td>{product.product_name}</td>
                        <td>{product.brand || "—"}</td>
                        <td>
                          {product.quantity} {product.unit || "units"}
                        </td>
                        <td>{formatCurrency(product.price)}</td>
                        <td>{formatCurrency(product.subtotal)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="quotation-document-summary">
              <div>
                <span>Subtotal</span>
                <strong>{formatCurrency(estimatedTotal)}</strong>
              </div>

              <div className="quotation-document-grand-total">
                <span>ESTIMATED TOTAL</span>
                <strong>{formatCurrency(estimatedTotal)}</strong>
              </div>
            </div>

            <section className="quotation-document-terms">
              <h3>Terms & Conditions</h3>

              <p>
                1. This document is an estimated quotation, not a final invoice.
              </p>

              <p>
                2. Final product prices and stock availability are subject
                to confirmation by Zam Zam Traders.
              </p>

              <p>
                3. Applicable taxes and delivery charges will be confirmed
                separately.
              </p>
            </section>

            <footer className="quotation-document-footer">
              <p>Thank you for choosing Zam Zam Traders!</p>
              <strong>{SHOP.name}</strong>
            </footer>
          </section>

          {/* TOTAL AND ACTIONS */}

          <section className="quotation-total-card no-print">
            <div>
              <span>Products selected</span>
              <strong>{selectedProducts.length}</strong>
            </div>

            <div>
              <span>Estimated Total</span>
              <strong>{formatCurrency(estimatedTotal)}</strong>
            </div>

            <p>
              Final prices, stock availability, applicable taxes, and
              delivery charges must be confirmed by the shop.
            </p>
          </section>

          <section className="quotation-actions no-print">
            <button
              type="button"
              className="quotation-whatsapp-button"
              onClick={saveQuotationRequest}
              disabled={saving || selectedProducts.length === 0}
            >
              {saving ? "Saving..." : "Save Quotation Request"}
            </button>

            {WHATSAPP_NUMBERS.map((contact) => (
              <button
                key={contact.number}
                type="button"
                className="quotation-whatsapp-button"
                onClick={() => requestQuotation(contact.number)}
                disabled={
                  !savedQuotation || selectedProducts.length === 0
                }
              >
                Send via {contact.label}
              </button>
            ))}

            <button
              type="button"
              className="quotation-print-button"
              onClick={printQuotation}
              disabled={selectedProducts.length === 0}
            >
              Print / Save as PDF
            </button>
          </section>

          {savedQuotation && (
            <div className="quotation-message no-print" role="status">
              <strong>Quotation request saved!</strong>
              <p>
                Reference: {savedQuotation.quotation_number}
              </p>
              <p>
                Status: {savedQuotation.status || "Pending"}
              </p>
              You can now send the request to the shop through WhatsApp.
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default Quotation;
