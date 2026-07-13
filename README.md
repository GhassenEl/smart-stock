# SmartStock — Gestion intelligente des stocks

Application **React + Node** pour piloter un inventaire avec alertes IA (rupture, stock bas, surstock) et suggestions de réassort.

## Stack

| Couche | Port |
|--------|------|
| Web (Vite/React) | **3070** |
| API (Express) | **5070** |

## Fonctions

- Inventaire priorisé (SKU, couverture en jours)
- Point de commande (ROP = conso × lead × 1.2)
- Quantité suggérée vers le max
- Score santé entrepôt 0–100
- Entrées / sorties + historique
- Ajout de produits

## Lancer

```bat
cd mini-projects\fullstack\smart-stock
npm run install:all
npm run dev:api
npm run dev:web
```

- http://localhost:3070  
- http://localhost:5070/api/v1/health  
