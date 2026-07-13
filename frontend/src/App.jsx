import { useCallback, useEffect, useState } from 'react';

const API = '';

const STATUS_FR = {
  OK: 'OK',
  LOW: 'Bas',
  STOCKOUT: 'Rupture',
  OVERSTOCK: 'Surstock',
};

export default function App() {
  const [insights, setInsights] = useState(null);
  const [movements, setMovements] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: 'Petfood',
    qty: 10,
    minQty: 5,
    maxQty: 40,
    avgDailySales: 1,
    unitCost: 10,
  });

  const load = useCallback(() => {
    Promise.all([
      fetch(`${API}/api/v1/insights`).then((r) => r.json()),
      fetch(`${API}/api/v1/movements`).then((r) => r.json()),
    ])
      .then(([ins, mov]) => {
        setInsights(ins);
        setMovements(mov.items || []);
        setError('');
      })
      .catch(() => setError('API down — lancez le backend (:5070)'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const move = async (productId, delta) => {
    await fetch(`${API}/api/v1/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, delta, reason: delta > 0 ? 'entrée' : 'sortie' }),
    });
    load();
  };

  const addProduct = async (e) => {
    e.preventDefault();
    await fetch(`${API}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setForm((f) => ({ ...f, name: '', sku: '' }));
    load();
  };

  if (!insights && !error) return <p className="page muted">Chargement…</p>;

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">IA stocks · réassort · alertes</p>
        <h1>SmartStock</h1>
        <p className="lead">Gestion intelligente des stocks — santé entrepôt, ruptures, suggestions de commande.</p>
      </header>

      {error && <p className="error">{error}</p>}

      {insights && (
        <>
          <section className="kpis">
            <div className="kpi">
              <span>Santé stocks</span>
              <strong>{insights.healthScore}/100</strong>
            </div>
            <div className="kpi">
              <span>Ruptures</span>
              <strong className="bad">{insights.counts.stockout}</strong>
            </div>
            <div className="kpi">
              <span>Bas</span>
              <strong className="warn">{insights.counts.low}</strong>
            </div>
            <div className="kpi">
              <span>Surstock</span>
              <strong>{insights.counts.over}</strong>
            </div>
            <div className="kpi">
              <span>Budget réassort</span>
              <strong>{insights.reorderValueEstimate} TND</strong>
            </div>
          </section>

          <section className="panel">
            <h2>Recommandations IA</h2>
            <ul>
              {insights.recommendations.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="muted tiny">{insights.model}</p>
          </section>

          <section className="panel">
            <h2>Inventaire priorisé</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Produit</th>
                    <th>Qty</th>
                    <th>Jours</th>
                    <th>Cmd</th>
                    <th>Statut</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {insights.items.map((it) => (
                    <tr key={it.id} className={`row-${it.status.toLowerCase()}`}>
                      <td>{it.sku}</td>
                      <td>
                        <b>{it.name}</b>
                        <div className="muted tiny">{it.category}</div>
                      </td>
                      <td>{it.qty}</td>
                      <td>{it.daysCover} j</td>
                      <td>{it.suggestedOrder || '—'}</td>
                      <td>
                        <span className={`tag ${it.status.toLowerCase()}`}>{STATUS_FR[it.status]}</span>
                      </td>
                      <td className="acts">
                        <button type="button" onClick={() => move(it.id, -1)}>−1</button>
                        <button type="button" onClick={() => move(it.id, 5)}>+5</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <div className="grid2">
        <section className="panel">
          <h2>Nouveau produit</h2>
          <form className="form" onSubmit={addProduct}>
            <input required placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            <input type="number" placeholder="Qté" value={form.qty} onChange={(e) => setForm({ ...form, qty: +e.target.value })} />
            <input type="number" placeholder="Min" value={form.minQty} onChange={(e) => setForm({ ...form, minQty: +e.target.value })} />
            <button type="submit" className="primary">Ajouter</button>
          </form>
        </section>

        <section className="panel">
          <h2>Mouvements</h2>
          <ul className="moves">
            {movements.slice(0, 8).map((m) => (
              <li key={m.id}>
                <span>{m.sku}</span>
                <b className={m.delta >= 0 ? 'ok' : 'bad'}>{m.delta > 0 ? '+' : ''}{m.delta}</b>
                <em>{m.reason}</em>
              </li>
            ))}
            {!movements.length && <li className="muted">Aucun mouvement</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
