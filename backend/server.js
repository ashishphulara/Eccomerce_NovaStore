import express from "express";
import cors from "cors";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const DATA_DIR = path.join(__dirname, "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

app.use(cors());
app.use(express.json());

async function readJson(filePath) {
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/categories", async (_req, res) => {
  try {
    const products = await readJson(PRODUCTS_FILE);
    const categories = ["All", ...new Set(products.map((p) => p.category))];
    res.json(categories);
  } catch (err) {
    console.error("Failed to load categories:", err);
    res.status(500).json({ error: "Failed to load categories" });
  }
});

app.get("/api/products", async (req, res) => {
  try {
    let products = await readJson(PRODUCTS_FILE);
    const { category, search, sort } = req.query;

    if (category && category !== "All") {
      products = products.filter(
        (p) => p.category.toLowerCase() === String(category).toLowerCase()
      );
    }

    if (search) {
      const q = String(search).trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (sort === "price-asc") {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      products.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      products.sort((a, b) => b.rating - a.rating);
    }

    res.json(products);
  } catch (err) {
    console.error("Failed to load products:", err);
    res.status(500).json({ error: "Failed to load products" });
  }
});

app.get("/api/products/:id", async (req, res) => {
  try {
    const products = await readJson(PRODUCTS_FILE);
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
  } catch (err) {
    console.error("Failed to load product:", err);
    res.status(500).json({ error: "Failed to load product" });
  }
});

app.get("/api/orders", async (_req, res) => {
  try {
    const orders = await readJson(ORDERS_FILE);
    res.json(orders);
  } catch (err) {
    console.error("Failed to load orders:", err);
    res.status(500).json({ error: "Failed to load orders" });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const { customer, items } = req.body;

    if (!customer?.name?.trim() || !customer?.email?.trim() || !customer?.address?.trim()) {
      return res.status(400).json({ error: "Customer name, email, and address are required." });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order must contain at least one item." });
    }

    const products = await readJson(PRODUCTS_FILE);
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      const quantity = Number(item.quantity);

      if (!product) {
        return res.status(400).json({ error: `Invalid product ID: ${item.productId}` });
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: `Invalid quantity for ${product.name}` });
      }
      if (product.stock < quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${product.name} (available: ${product.stock})`,
        });
      }

      product.stock -= quantity;
      const lineTotal = Number((product.price * quantity).toFixed(2));
      subtotal += lineTotal;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        lineTotal,
      });
    }

    const shipping = subtotal >= 100 ? 0 : 8.99;
    const total = Number((subtotal + shipping).toFixed(2));

    const newOrder = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      status: "Confirmed",
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim(),
        address: customer.address.trim(),
      },
      items: orderItems,
      subtotal: Number(subtotal.toFixed(2)),
      shipping,
      total,
    };

    const orders = await readJson(ORDERS_FILE);
    orders.unshift(newOrder);

    await writeJson(PRODUCTS_FILE, products);
    await writeJson(ORDERS_FILE, orders);

    res.status(201).json(newOrder);
  } catch (err) {
    console.error("Failed to create order:", err);
    res.status(500).json({ error: "Failed to create order" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
