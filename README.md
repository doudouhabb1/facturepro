# FacturePro

Application web de gestion de factures réalisée en **HTML, CSS et JavaScript**, sans framework et sans base de données. Les données sont enregistrées dans le **LocalStorage** du navigateur. Elle comprend une **page d'accueil publique** et un **espace de gestion** complet.

## Lancer le projet

1. Ouvrir le dossier `FacturePro` dans Visual Studio Code.
2. Ouvrir le fichier `index.html` : c'est la page d'accueil publique.
3. Faire un clic droit puis **Ouvrir avec Microsoft Edge** (ou double-cliquer sur `index.html`).
4. Cliquer sur **« Ouvrir l'application »** pour accéder au tableau de bord.

Le projet fonctionne directement en double-clic. Il est aussi possible d'utiliser l'extension **Live Server** de VS Code : clic droit sur `index.html` → **Open with Live Server**.

Des données de démonstration sont créées automatiquement au premier lancement de l'application : 5 clients, 8 produits et 6 factures.

## Fonctionnalités

- Page d'accueil publique : présentation de l'application et accès à l'espace de gestion.
- Tableau de bord : clients, produits, factures, chiffre d'affaires, factures payées / non payées, graphique des 6 derniers mois, alertes de stock.
- Clients : ajouter, modifier, supprimer, rechercher, afficher.
- Produits : ajouter, modifier, supprimer, rechercher, afficher.
- Stock : quantités disponibles, entrées, sorties, ajustement exact, seuil d'alerte, historique des mouvements.
- Factures : créer, modifier, supprimer, afficher, rechercher et filtrer.
- Calculs automatiques : total des lignes, sous-total HT, TVA, total TTC.
- Paiements : marquer une facture payée / non payée, dates de paiement, filtres.
- Impression : fiche de facture au format A4 via `window.print()`.
- Données persistantes : LocalStorage, bouton de réinitialisation de la démonstration.

## Structure du projet

```
FacturePro/
├── index.html              Page d'accueil publique
├── dashboard.html          Tableau de bord
├── clients.html            Page clients
├── produits.html           Page produits
├── stock.html              Page stock
├── factures.html           Liste des factures
├── facture-form.html       Création / modification d'une facture
├── facture-detail.html     Détail et impression d'une facture
├── favicon.svg
├── css/
│   └── style.css           Design, responsive et styles d'impression
├── js/
│   ├── app.js              Noyau commun (données, utilitaires, navigation)
│   ├── dashboard.js
│   ├── clients.js
│   ├── produits.js
│   ├── stock.js
│   ├── factures.js
│   ├── facture-form.js
│   └── facture-detail.js
├── README.md
└── GUIDE.md                Explication détaillée pour la présentation
```

## Documentation

Le fichier **GUIDE.md** contient l'explication complète : rôle de chaque fichier, fonctionnement du stockage, formules de calcul, personnalisation et scénario de démonstration.
