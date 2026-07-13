import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeInventory, SEED_PRODUCTS } from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, '../data/store.json');
const PORT = Number(process.env.PORT || 5070);

function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA, 'utf8'));
  } catch {
    const seed = { products: SEED_PRODUCTS, movements: [] };
    save(seed);
    return seed;
  }
}

function save(store) {
  fs.mkdirSync(path.dirname(DATA), { recursive: true });
  fs.writeFileSync(DATA, JSON.stringify(store, null, 2));
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true, service: 'smart-stock' });
});

app.get('/api/v1/products', (_req, res) => {
  res.json({ items: load().products });
});

app.get('/api/v1/insights', (_req, res) => {
  const store = load();
  res.json(analyzeInventory(store.products));
});

app.post('/api/v1/products', (req, res) => {
  const store = load();
  const p = {
    id: `p${Date.now()}`,
    sku: String(req.body.sku || '').trim() || `SKU-${Date.now()}`,
    name: String(req.body.name || 'Produit').trim(),
    category: String(req.body.category || 'Divers').trim(),
    qty: Number(req.body.qty) || 0,
    minQty: Number(req.body.minQty) || 5,
    maxQty: Number(req.body.maxQty) || 50,
    avgDailySales: Number(req.body.avgDailySales) || 1,
    leadDays: Number(req.body.leadDays) || 5,
    unitCost: Number(req.body.unitCost) || 10,
  };
  store.products.push(p);
  save(store);
  res.status(201).json(p);
});

app.post('/api/v1/move', (req, res) => {
  const { productId, delta, reason = 'ajuste' } = req.body || {};
  const store = load();
  const p = store.products.find((x) => x.id === productId);
  if (!p) return res.status(404).json({ error: 'produit introuvable' });
  const d = Number(delta) || 0;
  p.qty = Math.max(0, (Number(p.qty) || 0) + d);
  store.movements.unshift({
    id: `m${Date.now()}`,
    at: new Date().toISOString(),
    productId,
    sku: p.sku,
    delta: d,
    reason,
    qtyAfter: p.qty,
  });
  store.movements = store.movements.slice(0, 200);
  save(store);
  res.json({ product: p, insights: analyzeInventory(store.products) });
});

app.get('/api/v1/movements', (_req, res) => {
  res.json({ items: load().movements.slice(0, 40) });
});

app.listen(PORT, () => console.log(`SmartStock API http://localhost:${PORT}`));
