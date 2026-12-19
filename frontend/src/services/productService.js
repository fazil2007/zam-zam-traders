const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/products`;

export async function getProducts(signal) {
  const response = await fetch(API_URL, { signal });

  if (!response.ok) {
    throw new Error("Failed to fetch products");
  }

  return response.json();
}
