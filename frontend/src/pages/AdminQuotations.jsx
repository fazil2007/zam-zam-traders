import { useInitialLoad } from "../services/useInitialLoad";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminQuotations.css";

const API_URL = `${
  import.meta.env.VITE_API_URL || "http://localhost:5000"
}/api`;

function AdminQuotations() {
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");

  const [notes, setNotes] = useState({});

  // Load quotations
  const loadQuotations = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      const response = await fetch(`${API_URL}/quotations`, {
        signal,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");

        navigate("/admin/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load quotations."
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid quotation data received.");
      }

      setQuotations(data);

      const existingNotes = {};

      data.forEach((quotation) => {
        existingNotes[quotation.quotation_id] =
          quotation.admin_notes || "";
      });

      setNotes(existingNotes);
    } catch (err) {
      if (signal?.aborted) return;
      console.error("Quotation loading error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [navigate]);

  useInitialLoad(loadQuotations);

  // Update quotation status
  const updateStatus = async (quotationId, status) => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      setUpdatingId(quotationId);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/quotations/${quotationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status,
            admin_notes: notes[quotationId] || "",
          }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");

        navigate("/admin/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update quotation."
        );
      }

      setMessage(
        `Quotation successfully ${status.toLowerCase()}.`
      );

      await loadQuotations();
    } catch (err) {
      console.error("Quotation update error:", err);
      setError(err.message || "Unable to update quotation.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Currency formatting
  const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // Quotation fields are customer input. Encode them for the print document.
  function escapeText(value) {
    const span = document.createElement("span");
    span.textContent = String(value ?? "");
    return span.innerHTML;
  }

  // Print quotation
  const printQuotation = (quotation) => {
    const items = Array.isArray(quotation.items)
      ? quotation.items
      : [];

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the quotation.");
      return;
    }

    const rows = items
      .map(
        (item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeText(item.product_name || "")} ${escapeText(item.variant_value || "")}</td>
            <td>${escapeText(item.brand || "")}</td>
            <td>${escapeText(item.quantity)} ${escapeText(item.unit || "")}</td>
            <td>${formatCurrency(item.unit_price)}</td>
            <td>${formatCurrency(item.subtotal)}</td>
          </tr>
        `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeText(quotation.quotation_number)}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 35px;
              color: #222;
            }

            h1 {
              color: #174532;
              margin-bottom: 5px;
            }

            .header {
              text-align: center;
              border-bottom: 3px solid #b99535;
              padding-bottom: 20px;
              margin-bottom: 25px;
            }

            .details {
              line-height: 1.9;
              margin-bottom: 30px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
            }

            th {
              background: #173e2e;
              color: white;
            }

            th, td {
              border: 1px solid #ddd;
              padding: 12px;
              text-align: left;
            }

            .total {
              text-align: right;
              margin-top: 25px;
              font-size: 20px;
              font-weight: bold;
            }

            .footer {
              margin-top: 60px;
              text-align: center;
              color: #666;
            }

            @media print {
              body {
                padding: 10px;
              }
            }
          </style>
        </head>

        <body>
          <div class="header">
            <h1>Zam Zam Traders</h1>
            <p>Building Materials & Hardware</p>
            <h2>QUOTATION</h2>
          </div>

          <div class="details">
            <strong>Quotation No:</strong>
            ${escapeText(quotation.quotation_number)}<br>

            <strong>Date:</strong>
            ${formatDate(quotation.created_at)}<br>

            <strong>Customer:</strong>
            ${escapeText(quotation.customer_name)}<br>

            <strong>Phone:</strong>
            ${escapeText(quotation.customer_phone)}<br>

            <strong>Address:</strong>
            ${escapeText(quotation.customer_address || "—")}<br>

            <strong>Status:</strong>
            ${escapeText(quotation.status)}
          </div>

          <table>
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
              ${rows}
            </tbody>
          </table>

          <div class="total">
            Estimated Total:
            ${formatCurrency(quotation.subtotal)}
          </div>

          <div class="footer">
            <p>Thank you for choosing Zam Zam Traders!</p>
            <p>Prices and availability are subject to confirmation.</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  // Statistics
  const total = quotations.length;

  const pending = quotations.filter(
    (q) => q.status === "Pending"
  ).length;

  const approved = quotations.filter(
    (q) => q.status === "Approved"
  ).length;

  const rejected = quotations.filter(
    (q) => q.status === "Rejected"
  ).length;

  return (
    <main className="admin-quotations">
      <div className="quotation-admin-header">
        <div>
          <p className="quotation-eyebrow">
            BUSINESS MANAGEMENT
          </p>

          <h1>Manage Quotations</h1>

          <p>
            View customer requests and manage quotation approvals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { setLoading(true); setError(""); loadQuotations(); }}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="quotation-error">
          {error}
        </div>
      )}

      {message && (
        <div className="quotation-success">
          {message}
        </div>
      )}

      {/* Statistics */}
      <section className="quotation-stats">
        <div>
          <span>Total Quotations</span>
          <h2>{total}</h2>
        </div>

        <div>
          <span>Pending</span>
          <h2>{pending}</h2>
        </div>

        <div>
          <span>Approved</span>
          <h2>{approved}</h2>
        </div>

        <div>
          <span>Rejected</span>
          <h2>{rejected}</h2>
        </div>
      </section>

      {/* Quotation list */}
      <section className="quotation-list-section">
        <h2>Customer Quotation Requests</h2>

        {loading ? (
          <p>Loading quotations...</p>
        ) : quotations.length === 0 ? (
          <div className="quotation-empty">
            <h3>No quotations yet</h3>
            <p>
              Customer quotation requests will appear here.
            </p>
          </div>
        ) : (
          quotations.map((quotation) => {
            const items = Array.isArray(quotation.items)
              ? quotation.items
              : [];

            return (
              <article
                className="quotation-admin-card"
                key={quotation.quotation_id}
              >
                <div className="quotation-card-heading">
                  <div>
                    <h3>
                      {quotation.quotation_number}
                    </h3>

                    <small>
                      {formatDate(quotation.created_at)}
                    </small>
                  </div>

                  <span
                    className={`quotation-status ${(
                      quotation.status || "Pending"
                    ).toLowerCase()}`}
                  >
                    {quotation.status || "Pending"}
                  </span>
                </div>

                {/* Customer details */}
                <div className="quotation-customer-details">
                  <div>
                    <strong>Customer</strong>
                    <p>{quotation.customer_name}</p>
                  </div>

                  <div>
                    <strong>Phone</strong>
                    <p>{quotation.customer_phone}</p>
                  </div>

                  <div>
                    <strong>Address</strong>
                    <p>
                      {quotation.customer_address || "Not provided"}
                    </p>
                  </div>
                </div>

                {/* Products */}
                <h4>Requested Products</h4>

                <div className="quotation-table-wrapper">
                  <table className="quotation-products-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Brand</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {items.map((item, index) => (
                        <tr key={`${quotation.quotation_id}-${index}`}>
                          <td>{item.product_name} {item.variant_value}</td>
                          <td>{item.brand || "—"}</td>
                          <td>
                            {item.quantity} {item.unit}
                          </td>
                          <td>
                            {formatCurrency(item.unit_price)}
                          </td>
                          <td>
                            {formatCurrency(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="quotation-total">
                  Estimated Total:{" "}
                  <strong>
                    {formatCurrency(quotation.subtotal)}
                  </strong>
                </div>

                {/* Admin notes */}
                <div className="quotation-notes">
                  <label>
                    Admin Notes
                  </label>

                  <textarea
                    value={notes[quotation.quotation_id] || ""}
                    onChange={(e) =>
                      setNotes((previous) => ({
                        ...previous,
                        [quotation.quotation_id]: e.target.value,
                      }))
                    }
                    placeholder="Enter notes for this quotation..."
                    rows="3"
                  />
                </div>

                {/* Actions */}
                <div className="quotation-admin-actions">
                  <button
                    type="button"
                    className="quotation-print-button"
                    onClick={() => printQuotation(quotation)}
                  >
                    🖨️ Print Quotation
                  </button>

                  <button
                    type="button"
                    className="quotation-approve-button"
                    disabled={updatingId === quotation.quotation_id}
                    onClick={() =>
                      updateStatus(
                        quotation.quotation_id,
                        "Approved"
                      )
                    }
                  >
                    Approve
                  </button>

                  <button
                    type="button"
                    className="quotation-reject-button"
                    disabled={updatingId === quotation.quotation_id}
                    onClick={() =>
                      updateStatus(
                        quotation.quotation_id,
                        "Rejected"
                      )
                    }
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="quotation-pending-button"
                    disabled={updatingId === quotation.quotation_id}
                    onClick={() =>
                      updateStatus(
                        quotation.quotation_id,
                        "Pending"
                      )
                    }
                  >
                    Set Pending
                  </button>
                </div>

                {updatingId === quotation.quotation_id && (
                  <p>Updating quotation...</p>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}

export default AdminQuotations;
