# FacturePro

Application web de gestion de factures réalisée en **HTML, CSS et JavaScript**, sans framework et sans base de données. Les données sont enregistrées dans le **LocalStorage** du navigateur. Elle propose **deux profils** : un espace **Administrateur** protégé par un code, et un espace **Client** en accès libre.

## Lancer le projet

1. Ouvrir le dossier `FacturePro` dans Visual Studio Code.
2. Ouvrir le fichier `index.html` : c'est la page d'accueil qui propose le choix du profil.
3. Faire un clic droit puis **Ouvrir avec Microsoft Edge** (ou double-cliquer sur `index.html`).
4. Choisir **Administrateur** (code : `1234`) ou **Client**.

Le projet fonctionne directement en double-clic. Il est aussi possible d'utiliser l'extension **Live Server** de VS Code : clic droit sur `index.html` → **Open with Live Server**.

Des données de démonstration sont créées automatiquement au premier lancement : 5 clients, 8 produits et 6 factures.

## Les deux profils

### Administrateur

- Accès protégé par le code **1234** (page `admin-login.html`).
- Gestion complète : clients, produits, stock, factures, paiements, impression.
- Bouton **Déconnexion** et lien **Accueil** dans le menu.
- Un accès direct au tableau de bord sans code renvoie vers la page de connexion.

### Client

- Accès libre depuis la page d'accueil (`client.html`), sans code.
- Choix du compte client (« Je suis »).
- Consultation des produits disponibles, recherche et filtre par catégorie.
- Sélection des articles et des quantités, calcul automatique HT / TVA / TTC.
- Enregistrement de demandes dans le LocalStorage.
- Consultation de ses factures : total facturé, déjà payé, reste à payer, filtres payées / à payer.
- Détail et impression d'une facture en **lecture seule** (aucun bouton de modification ou de suppression).

## Fonctionnalités

- Page d'accueil : choix entre le profil Administrateur et le profil Client.
- Connexion administrateur : code d'accès, message d'erreur si le code est incorrect.
- Tableau de bord : clients, produits, factures, chiffre d'affaires, factures payées / non payées, graphique des 6 derniers mois, alertes de stock.
- Clients : ajouter, modifier, supprimer, rechercher, afficher.
- Produits : ajouter, modifier, supprimer, rechercher, afficher.
- Stock : quantités disponibles, entrées, sorties, ajustement exact, seuil d'alerte, historique des mouvements.
- Factures : créer, modifier, supprimer, afficher, rechercher et filtrer.
- Calculs automatiques : total des lignes, sous-total HT, TVA, total TTC.
- Paiements : marquer une facture payée / non payée, dates de paiement, filtres.
- Espace client : catalogue, sélection avec quantités, demandes, factures et paiements.
- Impression : fiche de facture au format A4 via `window.print()`.
- Données persistantes : LocalStorage, bouton de réinitialisation de la démonstration.

## Structure du projet

```
FacturePro/
├── index.html              Accueil : choix Administrateur / Client
├── admin-login.html        Connexion administrateur (code)
├── client.html             Espace client (produits, sélection, factures)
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
│   ├── app.js              Noyau commun (données, session, navigation)
│   ├── accueil.js          Rappel de session sur l'accueil
│   ├── admin-login.js      Vérification du code administrateur
│   ├── client.js           Espace client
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

## Stockage local

| Clé LocalStorage | Contenu |
|---|---|
| `facturepro_data_v1` | Clients, produits, factures et mouvements de stock |
| `facturepro_paniers_v1` | Sélections en cours, par client |
| `facturepro_demandes_v1` | Demandes enregistrées depuis l'espace client |
| `facturepro_client_id` | Compte client sélectionné |

La session administrateur est stockée dans le `sessionStorage` (`facturepro_role`) : elle est effacée à la fermeture de l'onglet ou lors de la déconnexion.

## Documentation

Le fichier **GUIDE.md** contient l'explication complète : rôle de chaque fichier, fonctionnement du stockage, formules de calcul, personnalisation et scénario de démonstration.
