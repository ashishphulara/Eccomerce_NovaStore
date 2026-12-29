const API_BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchCategories() {
  return request("/categories");
}

export function fetchProducts({ category = "All", search = "", sort = "" } = {}) {
  const params = new URLSearchParams();
  if (category && category !== "All") params.set("category", category);
  if (search.trim()) params.set("search", search.trim());
  if (sort) params.set("sort", sort);

  const query = params.toString();
  return request(`/products${query ? `?${query}` : ""}`);
}

export function fetchOrders() {
  return request("/orders");
}

export function createOrder(payload) {
  return request("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
