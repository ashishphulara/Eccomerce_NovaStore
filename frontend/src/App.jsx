import { useEffect, useMemo, useState } from "react";
import { createOrder, fetchCategories, fetchOrders, fetchProducts } from "./api.js";
import ProductVisual from "./components/ProductVisual.jsx";

const CART_STORAGE_KEY = "novashop_cart_v1";

function formatPrice(value) {
  return `$${Number(value).toFixed(2)}`;
}

export default function App() {
  const [view, setView] = useState("shop"); // "shop" | "orders"
  const [categories, setCategories] = useState(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const [customer, setCustomer] = useState({ name: "", email: "", address: "" });
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const [toast, setToast] = useState("");

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingProducts(true);
    setProductsError("");

    fetchProducts({ category: selectedCategory, search, sort })
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((err) => {
        if (active) setProductsError(err.message);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, search, sort]);

  useEffect(() => {
    if (view === "orders") {
      setLoadingOrders(true);
      fetchOrders()
        .then(setOrders)
        .catch(() => {})
        .finally(() => setLoadingOrders(false));
    }
  }, [view]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setSelectedProduct(null);
        setCartOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function showToast(message) {
    setToast(message);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(""), 2400);
  }

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          showToast(`Only ${product.stock} in stock`);
          return prev;
        }
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
    setLastOrder(null);
    showToast(`Added "${product.name}" to cart`);
  }

  function updateCartQty(id, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.quantity + delta;
          if (nextQty > item.stock) return item;
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shipping = subtotal === 0 || subtotal >= 100 ? 0 : 8.99;
  const total = subtotal + shipping;

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    setSubmittingOrder(true);
    setOrderError("");

    try {
      const created = await createOrder({
        customer,
        items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
      });
      setLastOrder(created);
      setCart([]);
      setCheckoutMode(false);
      setCustomer({ name: "", email: "", address: "" });

      // Refresh product stock
      const refreshed = await fetchProducts({ category: selectedCategory, search, sort });
      setProducts(refreshed);
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmittingOrder(false);
    }
  }

  return (
    <>
      <header className="header">
        <div className="header__inner">
          <button
            type="button"
            className="brand"
            onClick={() => setView("shop")}
            aria-label="NovaShop Home"
          >
            <span className="brand__mark">N</span>
            <span>NovaShop</span>
          </button>

          <div className="header__actions">
            <button
              type="button"
              className={`nav-btn ${view === "shop" ? "nav-btn--active" : ""}`}
              onClick={() => setView("shop")}
            >
              Shop
            </button>
            <button
              type="button"
              className={`nav-btn ${view === "orders" ? "nav-btn--active" : ""}`}
              onClick={() => setView("orders")}
            >
              Orders
            </button>
            <button
              type="button"
              className="cart-btn"
              onClick={() => {
                setCheckoutMode(false);
                setCartOpen(true);
              }}
              aria-label={`Open cart with ${cartCount} items`}
            >
              <span>Cart</span>
              <span className="cart-btn__badge">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {view === "shop" ? (
          <>
            <section className="hero">
              <div>
                <h1 className="hero__title">Everyday Essentials, Thoughtfully Curated</h1>
                <p className="hero__subtitle">
                  Browse electronics, apparel, accessories, and home goods powered by a React
                  frontend and Node.js REST API.
                </p>
              </div>
              <div className="hero__pill">Free shipping on orders $100+</div>
            </section>

            <section className="controls" aria-label="Filter and sort products">
              <div className="categories" role="tablist" aria-label="Categories">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat}
                    className={`pill ${selectedCategory === cat ? "pill--active" : ""}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="search-sort">
                <input
                  type="search"
                  className="input search-input"
                  placeholder="Search products..."
                  aria-label="Search products"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </section>

            {productsError && (
              <div className="alert alert--error" role="alert">
                {productsError} — Make sure the Node.js backend is running on port 5000.
              </div>
            )}

            {loadingProducts ? (
              <div className="empty-state">Loading products...</div>
            ) : products.length === 0 ? (
              <div className="empty-state">No products match your search or filter.</div>
            ) : (
              <div className="product-grid">
                {products.map((product) => (
                  <article key={product.id} className="card">
                    <div
                      className="card__media"
                      onClick={() => setSelectedProduct(product)}
                    >
                      <ProductVisual category={product.category} color={product.color} />
                      {product.badge && <span className="card__badge">{product.badge}</span>}
                    </div>

                    <div className="card__body">
                      <div className="card__meta">
                        <span>{product.category}</span>
                        <span>★ {product.rating.toFixed(1)}</span>
                      </div>

                      <h2
                        className="card__title"
                        onClick={() => setSelectedProduct(product)}
                      >
                        {product.name}
                      </h2>

                      <p className="card__desc">{product.description}</p>

                      <div className="card__footer">
                        <span className="price">{formatPrice(product.price)}</span>
                        <button
                          type="button"
                          className="btn btn--primary"
                          disabled={product.stock === 0}
                          onClick={() => addToCart(product)}
                        >
                          {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <section aria-label="Order history">
            <h1 style={{ marginTop: 0 }}>Order History</h1>
            {loadingOrders ? (
              <div className="empty-state">Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="empty-state">
                No orders yet. Add items to your cart and complete checkout to see orders here.
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <article key={order.id} className="order-card">
                    <div className="order-card__top">
                      <div>
                        <strong>{order.id}</strong>{" "}
                        <span style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
                          • {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <span className="status-badge">{order.status}</span>
                    </div>
                    <p style={{ margin: "0 0 0.6rem", fontSize: "0.9rem" }}>
                      <strong>Ship to:</strong> {order.customer.name} ({order.customer.email}) —{" "}
                      {order.customer.address}
                    </p>
                    <ul style={{ margin: "0 0 0.6rem", paddingLeft: "1.2rem", fontSize: "0.9rem" }}>
                      {order.items.map((item) => (
                        <li key={item.productId}>
                          {item.name} × {item.quantity} — {formatPrice(item.lineTotal)}
                        </li>
                      ))}
                    </ul>
                    <div style={{ fontWeight: 700 }}>
                      Total: {formatPrice(order.total)}{" "}
                      <span style={{ fontWeight: 400, color: "var(--text-muted)", fontSize: "0.85rem" }}>
                        (Shipping: {order.shipping === 0 ? "Free" : formatPrice(order.shipping)})
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-product-title"
          onClick={() => setSelectedProduct(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal__close"
              aria-label="Close product details"
              onClick={() => setSelectedProduct(null)}
            >
              ×
            </button>
            <div className="modal__grid">
              <ProductVisual
                category={selectedProduct.category}
                color={selectedProduct.color}
                size="lg"
              />
              <div>
                <div className="card__meta" style={{ marginBottom: "0.35rem" }}>
                  <span>{selectedProduct.category}</span>
                  <span>★ {selectedProduct.rating.toFixed(1)}</span>
                </div>
                <h2 id="modal-product-title" style={{ margin: "0 0 0.5rem" }}>
                  {selectedProduct.name}
                </h2>
                <p style={{ color: "var(--text-muted)", marginTop: 0 }}>
                  {selectedProduct.description}
                </p>
                <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                  Availability: <strong>{selectedProduct.stock}</strong> in stock
                </p>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "1.25rem",
                  }}
                >
                  <span className="price" style={{ fontSize: "1.4rem" }}>
                    {formatPrice(selectedProduct.price)}
                  </span>
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={selectedProduct.stock === 0}
                    onClick={() => {
                      addToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                  >
                    {selectedProduct.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Cart & Checkout Drawer */}
      {cartOpen && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
          onClick={() => setCartOpen(false)}
        >
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer__header">
              <h2 className="drawer__title">
                {lastOrder
                  ? "Order Confirmed"
                  : checkoutMode
                    ? "Checkout"
                    : `Your Cart (${cartCount})`}
              </h2>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setCartOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="drawer__body">
              {lastOrder ? (
                <div className="alert alert--success">
                  <h3 style={{ marginTop: 0 }}>Thank you, {lastOrder.customer.name}!</h3>
                  <p style={{ margin: "0 0 0.5rem" }}>
                    Your order <strong>{lastOrder.id}</strong> has been placed.
                  </p>
                  <p style={{ margin: "0 0 0.85rem" }}>
                    Total charged: <strong>{formatPrice(lastOrder.total)}</strong>
                  </p>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => {
                      setCartOpen(false);
                      setView("orders");
                    }}
                  >
                    View Order History
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="empty-state">Your cart is empty.</div>
              ) : checkoutMode ? (
                <form id="checkout-form" className="form" onSubmit={handleCheckoutSubmit}>
                  {orderError && (
                    <div className="alert alert--error" role="alert">
                      {orderError}
                    </div>
                  )}
                  <div className="field">
                    <label htmlFor="cust-name">Full Name</label>
                    <input
                      id="cust-name"
                      className="input"
                      required
                      value={customer.name}
                      onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="cust-email">Email</label>
                    <input
                      id="cust-email"
                      type="email"
                      className="input"
                      required
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder="jane@example.com"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="cust-address">Shipping Address</label>
                    <textarea
                      id="cust-address"
                      className="input"
                      rows={3}
                      required
                      value={customer.address}
                      onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                      placeholder="123 Main St, City, State, ZIP"
                    />
                  </div>
                </form>
              ) : (
                <>
                  {subtotal > 0 && subtotal < 100 && (
                    <div className="alert" style={{ background: "#eff6ff", color: "#1e40af" }}>
                      Add <strong>{formatPrice(100 - subtotal)}</strong> more for free shipping!
                    </div>
                  )}
                  {cart.map((item) => (
                    <div key={item.id} className="cart-item">
                      <div className="cart-item__info">
                        <p className="cart-item__name">{item.name}</p>
                        <span className="cart-item__price">
                          {formatPrice(item.price)} each
                        </span>
                      </div>
                      <div className="qty-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() => updateCartQty(item.id, -1)}
                        >
                          −
                        </button>
                        <span className="qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => updateCartQty(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="remove-btn"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeFromCart(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>

            {!lastOrder && cart.length > 0 && (
              <div className="drawer__footer">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
                </div>
                <div className="summary-row summary-row--total">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>

                {checkoutMode ? (
                  <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.85rem" }}>
                    <button
                      type="button"
                      className="btn btn--secondary"
                      style={{ flex: 1 }}
                      onClick={() => setCheckoutMode(false)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      className="btn btn--primary"
                      style={{ flex: 2 }}
                      disabled={submittingOrder}
                    >
                      {submittingOrder ? "Placing Order..." : "Place Order"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn--primary"
                    style={{ width: "100%", marginTop: "0.85rem" }}
                    onClick={() => setCheckoutMode(true)}
                  >
                    Proceed to Checkout
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
