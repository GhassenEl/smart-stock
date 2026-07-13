/**
 * Moteur IA stocks — alertes, réassort, score santé entrepôt.
 */

export function analyzeInventory(products) {
  const items = [];
  let stockout = 0;
  let low = 0;
  let over = 0;
  let ok = 0;
  let reorderValue = 0;

  for (const p of products) {
    const qty = Number(p.qty) || 0;
    const min = Number(p.minQty) || 0;
    const max = Number(p.maxQty) || Math.max(min * 3, 10);
    const daily = Math.max(0.1, Number(p.avgDailySales) || 1);
    const lead = Math.max(1, Number(p.leadDays) || 3);
    const unitCost = Number(p.unitCost) || 0;
    const daysLeft = qty / daily;
    const reorderPoint = Math.ceil(daily * lead * 1.2); // buffer 20%
    const suggestedOrder = Math.max(0, Math.ceil(max - qty));

    let status = 'OK';
    let priority = 0;
    const reasons = [];

    if (qty <= 0) {
      status = 'STOCKOUT';
      priority = 100;
      stockout++;
      reasons.push('Rupture totale');
    } else if (qty <= min || qty <= reorderPoint) {
      status = 'LOW';
      priority = 70 + Math.round((1 - qty / Math.max(min, 1)) * 20);
      low++;
      reasons.push(`Sous seuil (min=${min}, ROP=${reorderPoint})`);
    } else if (qty > max) {
      status = 'OVERSTOCK';
      priority = 40;
      over++;
      reasons.push(`Surstock (max=${max})`);
    } else {
      status = 'OK';
      ok++;
      reasons.push('Niveau nominal');
    }

    if (daysLeft < lead) {
      reasons.push(`Couverture ${daysLeft.toFixed(1)} j < lead ${lead} j`);
      priority = Math.max(priority, 80);
      if (status === 'OK') status = 'LOW';
    }

    if (status === 'STOCKOUT' || status === 'LOW') {
      reorderValue += suggestedOrder * unitCost;
    }

    items.push({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      qty,
      min,
      max,
      daysCover: Math.round(daysLeft * 10) / 10,
      reorderPoint,
      suggestedOrder,
      status,
      priority,
      reasons,
      value: Math.round(qty * unitCost * 100) / 100,
    });
  }

  items.sort((a, b) => b.priority - a.priority);

  const totalSku = products.length || 1;
  let health = 100;
  health -= stockout * 18;
  health -= low * 8;
  health -= over * 3;
  health = Math.max(0, Math.min(100, health));

  const recommendations = [];
  if (stockout) recommendations.push(`Commander en urgence ${stockout} SKU en rupture.`);
  if (low) recommendations.push(`Réassort recommandé pour ${low} SKU bas.`);
  if (over) recommendations.push(`Réduire les achats sur ${over} SKU en surstock.`);
  if (!stockout && !low) recommendations.push('Couverture saine — maintenir les cadences actuelles.');
  if (reorderValue > 0) {
    recommendations.push(`Budget réassort estimé : ${Math.round(reorderValue)} TND.`);
  }

  return {
    healthScore: health,
    counts: { total: totalSku, ok, low, stockout, over },
    reorderValueEstimate: Math.round(reorderValue),
    recommendations,
    items,
    model: 'SmartStock-AI-v1',
  };
}

export const SEED_PRODUCTS = [
  { id: 'p1', sku: 'CROQ-CHIEN-05', name: 'Croquettes Chien 5kg', category: 'Petfood', qty: 42, minQty: 20, maxQty: 80, avgDailySales: 3.2, leadDays: 5, unitCost: 28 },
  { id: 'p2', sku: 'CROQ-CHAT-02', name: 'Croquettes Chat 2kg', category: 'Petfood', qty: 8, minQty: 15, maxQty: 60, avgDailySales: 2.5, leadDays: 4, unitCost: 18 },
  { id: 'p3', sku: 'LITIERE-10', name: 'Litière 10L', category: 'Accessoires', qty: 0, minQty: 10, maxQty: 40, avgDailySales: 1.8, leadDays: 7, unitCost: 12 },
  { id: 'p4', sku: 'JOUET-BAL', name: 'Balle jouet', category: 'Accessoires', qty: 95, minQty: 20, maxQty: 50, avgDailySales: 0.6, leadDays: 10, unitCost: 4 },
  { id: 'p5', sku: 'SHAMP-CHIEN', name: 'Shampoing chien', category: 'Soins', qty: 22, minQty: 8, maxQty: 35, avgDailySales: 0.9, leadDays: 6, unitCost: 15 },
  { id: 'p6', sku: 'FRIAND-SAUM', name: 'Friandises saumon', category: 'Petfood', qty: 5, minQty: 12, maxQty: 45, avgDailySales: 2.1, leadDays: 3, unitCost: 9 },
  { id: 'p7', sku: 'LAISSE-M', name: 'Laisse taille M', category: 'Accessoires', qty: 18, minQty: 10, maxQty: 30, avgDailySales: 0.7, leadDays: 8, unitCost: 14 },
  { id: 'p8', sku: 'GAMELLE-INOX', name: 'Gamelle inox', category: 'Accessoires', qty: 3, minQty: 8, maxQty: 25, avgDailySales: 1.1, leadDays: 5, unitCost: 11 },
];
