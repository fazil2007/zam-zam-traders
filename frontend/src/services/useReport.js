import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const base = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function useReport(path, from, to) {
  const navigate = useNavigate();
  const [revision, refresh] = useState(0);
  const [result, setResult] = useState(null);
  const valid = from && to && from <= to;
  const url = `${base}/api/${path}?${new URLSearchParams({ from, to })}`;
  const current = valid && result?.url === url && result.revision === revision ? result : null;

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function request() {
      try {
        const token = sessionStorage.getItem("adminToken");
        const response = token && await fetch(url, { signal, headers: { Authorization: `Bearer ${token}` } });
        if (signal.aborted) return;
        if (!response || [401, 403].includes(response.status)) {
          sessionStorage.removeItem("adminToken");
          sessionStorage.removeItem("adminUser");
          navigate("/admin/login", { replace: true });
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load the report.");
        if (!signal.aborted) setResult({ url, revision, data, lastUpdated: new Date() });
      } catch (err) {
        if (!signal.aborted) setResult({ url, revision, error: err.message || "Unable to load the report." });
      }
    }
    request();
    return () => controller.abort();
  }, [url, valid, revision, navigate]);

  return {
    data: current?.data, lastUpdated: current?.lastUpdated, loading: Boolean(valid && !current),
    error: valid ? current?.error : "Choose a start date on or before the end date.",
    reload: () => refresh(value => value + 1),
  };
}
