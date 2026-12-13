# Guide complet de FacturePro

Ce guide explique comment lancer le projet, comment il est organisé, comment fonctionnent les principales parties du code et comment le présenter à un professeur.

---

## 1. Présentation rapide

**FacturePro** est une application de gestion de factures pour une petite entreprise. Elle permet de gérer les clients, les produits, le stock et les factures.

Elle propose **deux profils distincts** :

- **Administrateur** : accès protégé par un code, gestion complète de l'application.
- **Client** : accès libre, consultation des produits, sélection avec quantités et suivi des factures.

Technologies utilisées :

- **HTML** : structure des pages.
- **CSS** : design moderne vert, blanc et gris clair, responsive (ordinateur, tablette, téléphone) et styles d'impression.
- **JavaScript** : toutes les fonctionnalités (ajout, modification, suppression, recherche, calculs, navigation, impression).
- **LocalStorage** : enregistrement des données dans le navigateur, sans serveur ni base de données.

Aucune installation, aucun compte et aucune connexion Internet ne sont nécessaires.

---

## 2. Lancer le projet

### Méthode 1 : double-clic (la plus simple)

1. Ouvrir le dossier `FacturePro`.
2. Double-cliquer sur `index.html` : la page d'accueil s'ouvre avec le choix du profil.
3. Choisir **Administrateur** (code `1234`) ou **Client**.
4. Si nécessaire, choisir **Microsoft Edge** comme navigateur.

### Méthode 2 : Visual Studio Code + Microsoft Edge

1. Ouvrir Visual Studio Code.
2. Menu **Fichier → Ouvrir le dossier** puis choisir le dossier `FacturePro`.
3. Dans l'explorateur, faire un clic droit sur `index.html` (page d'accueil).
4. Choisir **Ouvrir avec Live Server** (extension Live Server) ou ouvrir le fichier puis utiliser la commande **Afficher dans le navigateur**.

### Méthode 3 : Live Server

1. Installer l'extension **Live Server** dans VS Code.
2. Clic droit sur `index.html` → **Open with Live Server**.
3. Le navigateur s'ouvre sur une adresse du type `http://127.0.0.1:5500/index.html`.

> Les données sont stockées dans le navigateur et non dans les fichiers du projet. Elles restent donc disponibles après fermeture et réouverture de la page, tant que le même navigateur et le même profil sont utilisés.

### Première ouverture

Au premier lancement, l'application crée automatiquement des **données de démonstration** :

- 5 clients
- 8 produits
- 6 factures (4 payées et 2 non payées)
- un historique de mouvements de stock

Cela permet de voir immédiatement le tableau de bord rempli. Le bouton **« Réinitialiser les données de démonstration »**, en bas du tableau de bord, permet de revenir à cet état.

---

## 3. Rôle de chaque fichier

### Pages HTML

| Fichier | Rôle |
|---|---|
| `index.html` | Page d'accueil : choix entre le profil Administrateur et le profil Client. |
| `admin-login.html` | Connexion administrateur : saisie du code d'accès et message d'erreur. |
| `client.html` | Espace client : produits, sélection avec quantités, demandes et factures. |
| `dashboard.html` | Tableau de bord : statistiques, graphique, dernières factures, alertes de stock. |
| `clients.html` | Liste des clients avec recherche, ajout, modification et suppression. |
| `produits.html` | Catalogue des produits avec recherche, ajout, modification et suppression. |
| `stock.html` | Niveaux de stock, mouvements rapides, ajustement exact et historique. |
| `factures.html` | Liste des factures, filtres (toutes / payées / non payées), recherche, actions. |
| `facture-form.html` | Formulaire de création et de modification d'une facture. |
| `facture-detail.html` | Affichage complet d'une facture, paiement, impression et suppression (lecture seule en mode client). |

### Styles

| Fichier | Rôle |
|---|---|
| `css/style.css` | Tout le design : couleurs, cartes, tableaux, boutons, formulaires, fenêtres modales, responsive et impression A4. |

Les couleurs principales sont définies une seule fois en haut du fichier CSS :

```css
:root {
  --vert: #16a34a;
  --vert-fonce: #15803d;
  --vert-clair: #dcfce7;
  --blanc: #ffffff;
  --gris-100: #f1f5f9;
  --gris-200: #e2e8f0;
  --fond: #f4f7f4;
}
```

### JavaScript

| Fichier | Rôle |
|---|---|
| `js/app.js` | Noyau commun : constantes, données de démonstration, lecture/écriture LocalStorage, session et profils, calculs, formatage, navigation, icônes, notifications, confirmation de suppression. |
| `js/accueil.js` | Affiche le rappel de session administrateur sur la page d'accueil. |
| `js/admin-login.js` | Vérifie le code d'accès administrateur (`1234`) et ouvre le tableau de bord. |
| `js/client.js` | Espace client : produits, recherche, panier, quantités, demandes et factures du client. |
| `js/dashboard.js` | Calcule et affiche les statistiques, le graphique des 6 derniers mois, les dernières factures et les alertes de stock. |
| `js/clients.js` | Ajout, modification, suppression, recherche et affichage des clients. |
| `js/produits.js` | Ajout, modification, suppression, recherche et affichage des produits. |
| `js/stock.js` | Entrées, sorties, ajustements, seuils d'alerte et historique des mouvements. |
| `js/factures.js` | Liste, filtres, recherche, changement de statut et suppression des factures. |
| `js/facture-form.js` | Formulaire de facture, lignes dynamiques, calculs en direct, validation du stock, enregistrement. |
| `js/facture-detail.js` | Affichage de la facture, marquage payée/non payée, impression et suppression. |

---

## 4. Fonctionnement des données avec LocalStorage

Toutes les données sont regroupées dans une seule clé :

```js
const STORAGE_KEY = "facturepro_data_v1";
```

La structure ressemble à ceci :

```js
{
  clients: [
    {
      id, nom, contact, email, telephone, adresse, ville, dateCreation
    }
  ],
  produits: [
    {
      id, nom, reference, categorie, prix, stock, stockMin, dateCreation
    }
  ],
  factures: [
    {
      id, numero, clientId, clientNom, clientInfo,
      date, echeance, lignes, tvaTaux,
      sousTotal, tva, total,
      statut, datePaiement, notes, dateCreation
    }
  ],
  mouvements: [
    {
      id, produitId, produitNom, type, quantite, note, factureId, date
    }
  ]
}
```

Deux fonctions essentielles dans `js/app.js` :

```js
function getDonnees() {
  // lit le LocalStorage, ou crée les données de démonstration
}

function enregistrerDonnees(donnees) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(donnees));
}
```

Chaque page commence par `getDonnees()`, modifie l'objet en mémoire, puis appelle `enregistrerDonnees()`.

### Les autres clés utilisées

| Clé | Emplacement | Contenu |
|---|---|---|
| `facturepro_data_v1` | LocalStorage | Clients, produits, factures et mouvements de stock. |
| `facturepro_paniers_v1` | LocalStorage | Sélections en cours dans l'espace client, une par client. |
| `facturepro_demandes_v1` | LocalStorage | Demandes enregistrées par les clients. |
| `facturepro_client_id` | LocalStorage | Compte client actuellement sélectionné. |
| `facturepro_role` | sessionStorage | Session administrateur (effacée à la fermeture de l'onglet ou à la déconnexion). |

### Voir les données dans Microsoft Edge

1. Ouvrir le site dans Edge.
2. Appuyer sur **F12**.
3. Onglet **Application** (ou **Stockage**).
4. Rubrique **Local Storage**.
5. Sélectionner l'origine du projet (`file://` ou `http://127.0.0.1:5500`).
6. Cliquer sur la clé `facturepro_data_v1`.

Pour vider toutes les données : clic droit sur la clé → **Delete**, puis recharger la page. Les données de démonstration seront recréées.

---

## 5. Les calculs d'une facture

Chaque ligne contient un prix unitaire et une quantité :

```
Total de la ligne = Prix unitaire × Quantité
```

Puis, dans `js/app.js` :

```js
function calculerTotaux(lignes, tauxTva) {
  const sousTotal = arrondi(
    lignes.reduce((total, ligne) =>
      total + ligne.prixUnitaire * ligne.quantite, 0)
  );

  const tva = arrondi(sousTotal * tauxTva / 100);
  const total = arrondi(sousTotal + tva);

  return { sousTotal, tva, total };
}
```

Formules affichées :

```
Sous-total HT = somme des totaux des lignes
TVA           = Sous-total HT × taux de TVA / 100
Total TTC     = Sous-total HT + TVA
```

Le taux de TVA est de **19 %** par défaut, mais il peut être modifié pour chaque facture (0 %, 7 %, 13 %, 19 %, etc.). La valeur par défaut se trouve dans `js/app.js` :

```js
const TVA_DEFAUT = 19;
```

### Numérotation automatique

Le numéro est généré sous la forme `FAC-ANNÉE-0001` :

```js
function prochainNumeroFacture(factures, dateFacture) {
  // cherche le plus grand numéro de l'année
  // puis ajoute 1
}
```

Exemple : `FAC-2026-0007`.

---

## 6. Gestion du stock

Le stock est mis à jour de trois façons.

### a) Ajout d'un produit

Le stock initial saisi dans le formulaire crée une entrée « Stock initial » dans l'historique.

### b) Page Stock

- Bouton **+** : entrée rapide de 1 unité.
- Bouton **−** : sortie rapide de 1 unité.
- Bouton **Ajuster** : entrée, sortie ou quantité exacte, avec une note.

Chaque opération est enregistrée dans le tableau **Derniers mouvements**.

### c) Création ou modification d'une facture

Quand une facture est enregistrée, la quantité de chaque produit est retirée du stock :

```js
produit.stock = arrondi(produit.stock - ligne.quantite);
```

Quand une facture est supprimée, le stock est restitué :

```js
function restaurerStockFacture(donnees, factureId) {
  // remet les quantités dans le stock
  // supprime les mouvements liés à la facture
}
```

Lors d'une modification de facture, l'ancien stock est d'abord restitué, puis le nouveau est déduit. Cela évite les doublons.

Si la quantité demandée dépasse le stock disponible, l'enregistrement est bloqué avec un message d'erreur.

---

## 7. Suivi des paiements

Une facture possède un statut :

- `payee` : facture payée.
- `non_payee` : facture non payée.

Le bouton **« Marquer payée »** (page détail) ou l'icône de paiement (liste) modifie le statut et enregistre la date du jour dans `datePaiement`.

Le tableau de bord affiche :

- le nombre et le montant des factures payées ;
- le nombre et le montant des factures non payées ;
- le taux d'encaissement.

La page Factures permet de filtrer avec les onglets **Toutes**, **Payées** et **Non payées**. Une facture non payée dont l'échéance est dépassée est affichée en rouge avec la mention **En retard**.

---

## 8. Impression d'une facture

Depuis la page de détail, le bouton **Imprimer** appelle :

```js
window.print();
```

La feuille `css/style.css` contient une section `@media print` qui :

- masque le menu, la barre du haut, les boutons et les notifications ;
- ne garde que la facture ;
- adapte la page au format **A4** ;
- conserve les couleurs du tableau et des badges.

Dans la boîte de dialogue d'impression de Microsoft Edge, il est possible de choisir une imprimante ou **Microsoft Print to PDF** pour créer un fichier PDF de la facture.

---

## 9. Navigation entre les pages

### a) Les deux profils

La page `index.html` propose deux cartes : **Administrateur** et **Client**.

L'accès administrateur passe par `admin-login.html`. Le code est défini dans `js/app.js` :

```js
const CODE_ADMIN = "1234";
```

Après validation, la session est enregistrée dans le `sessionStorage` :

```js
sessionStorage.setItem("facturepro_role", "admin");
```

Les pages d'administration possèdent l'attribut `data-prive="admin"`. Si la session n'existe pas, `initialiserInterface()` redirige automatiquement vers la page de connexion :

```html
<body data-page="dashboard" data-prive="admin">
```

L'espace client (`client.html`) est public. Il sélectionne un compte client, affiche les produits disponibles, permet de composer une sélection avec des quantités, d'enregistrer une demande et de consulter les factures du compte. Les liens vers une facture ajoutent `?profil=client` : la page de détail masque alors les boutons de paiement, de modification et de suppression.

### b) Menu administrateur

Le menu de gauche est construit automatiquement dans `js/app.js` à partir de ce tableau :

```js
const PAGES_NAV = [
  { id: "dashboard", fichier: "dashboard.html", titre: "Tableau de bord" },
  { id: "clients",   fichier: "clients.html", titre: "Clients" },
  { id: "produits",  fichier: "produits.html", titre: "Produits" },
  { id: "stock",     fichier: "stock.html", titre: "Stock" },
  { id: "factures",  fichier: "factures.html", titre: "Factures" }
];
```

Chaque page indique sa rubrique active avec l'attribut `data-page` :

```html
<body data-page="clients">
```

La fonction `initialiserInterface()` génère le menu, met en surbrillance la page active, affiche le nombre de factures non payées et gère le menu mobile. Le bas du menu contient aussi les liens **Accueil** et **Déconnexion**.

L'espace client possède sa propre navigation : en-tête avec bouton **Accueil** et trois onglets (Produits, Ma sélection, Mes factures).

---

## 10. Principales fonctions à savoir expliquer

### `js/app.js`

| Fonction | Rôle |
|---|---|
| `getDonnees()` | Lit le LocalStorage ou crée les données de démonstration. |
| `enregistrerDonnees()` | Sauvegarde l'objet complet dans le LocalStorage. |
| `donneesDemo()` | Construit les clients, produits, factures et mouvements de démonstration. |
| `formatMontant()` | Affiche un montant au format français avec la devise. |
| `formatDate()` | Transforme `2026-12-12` en `12/12/2026`. |
| `calculerTotaux()` | Calcule le sous-total, la TVA et le total TTC. |
| `prochainNumeroFacture()` | Génère le numéro suivant `FAC-ANNÉE-0001`. |
| `restaurerStockFacture()` | Remet en stock les articles d'une facture supprimée. |
| `afficherToast()` | Affiche une notification de succès ou d'erreur. |
| `confirmer()` | Affiche une fenêtre de confirmation avant suppression. |
| `initialiserInterface()` | Construit le menu, vérifie la session administrateur et branche les éléments communs. |
| `definirRole()` / `deconnecter()` | Ouvre ou ferme la session administrateur (`sessionStorage`). |
| `estAdmin()` / `roleActuel()` | Indiquent si la session courante est celle de l'administrateur. |
| `definirClientActif()` / `clientActif()` | Mémorisent le compte client choisi dans l'espace client. |
| `lireDemandes()` / `enregistrerDemandes()` | Lisent et sauvegardent les demandes envoyées par les clients. |

### `js/accueil.js` et `js/admin-login.js`

- `accueil.js` affiche un rappel lorsque la session administrateur est déjà ouverte.
- `admin-login.js` contrôle le code saisi (`1234`), affiche « Code incorrect » sinon, puis ouvre la session et redirige vers le tableau de bord.

### `js/client.js`

- `rendreProduits()` : catalogue avec recherche et filtre par catégorie.
- `ajouterAuPanier()` / `modifierQuantite()` / `retirerDuPanier()` : gèrent la sélection du client.
- `totauxPanier()` : calcule le sous-total HT, la TVA et le total TTC de la sélection.
- `enregistrerDemande()` : sauvegarde la sélection dans `facturepro_demandes_v1`.
- `rendreFactures()` : statistiques et liste des factures du compte, avec filtres.

### `js/clients.js` et `js/produits.js`

- `afficherClients()` / `afficherProduits()` : filtrent et affichent les lignes du tableau.
- `ouvrirFormulaireClient()` / `ouvrirFormulaireProduit()` : remplissent la fenêtre modale.
- `enregistrerClient()` / `enregistrerProduit()` : valident puis sauvegardent.
- `gererActionsClient()` / `gererActionsProduit()` : détectent les clics sur Modifier ou Supprimer.

### `js/stock.js`

- `afficherStatistiquesStock()` : calcule le nombre de références, les unités, la valeur et les alertes.
- `afficherStock()` : affiche les produits avec leur statut.
- `afficherMouvements()` : affiche les 25 derniers mouvements.
- `enregistrerAjustement()` : applique une entrée, une sortie ou une quantité exacte.

### `js/facture-form.js`

- `ajouterLigne()` : crée une ligne de facture.
- `changerProduit()` : remplit automatiquement la désignation et le prix.
- `calculerTotauxAffiches()` : met à jour le récapitulatif en direct.
- `enregistrerFacture()` : valide, calcule, enregistre et met à jour le stock.

### `js/factures.js`

- `afficherFactures()` : applique le filtre et la recherche.
- `gererActionsFacture()` : change le statut de paiement ou supprime la facture.

### `js/facture-detail.js`

- `afficherFacture()` : construit la facture imprimable.
- `basculerPaiement()` : passe de payée à non payée, ou l'inverse.
- `supprimerFacture()` : confirme, restitue le stock et redirige.

---

## 11. Personnalisation

Tout est modifiable dans les fichiers, sans outil particulier.

### Changer la devise

Dans `js/app.js` :

```js
const DEVISE = "DT";
```

Remplacer `"DT"` par `"€"`, `"$"` ou toute autre devise.

### Changer la TVA par défaut

Dans `js/app.js` :

```js
const TVA_DEFAUT = 19;
```

La TVA reste modifiable facture par facture.

### Changer les informations de l'entreprise

Dans `js/app.js` :

```js
const ENTREPRISE = {
  nom: "FacturePro SARL",
  adresse: "12 avenue Habib Bourguiba",
  ville: "1000 Tunis",
  email: "contact@facturepro.tn",
  telephone: "+216 71 000 000",
  matricule: "MF : 1234567/A/M/000"
};
```

Ces informations apparaissent sur la facture imprimée.

### Changer les couleurs

Modifier les variables au début de `css/style.css` (`--vert`, `--vert-fonce`, `--fond`, etc.).

---

## 12. Tests effectués sur Microsoft Edge

Le projet a été testé sur **Microsoft Edge** :

- chargement des 10 pages sans erreur JavaScript ;
- choix du profil sur la page d'accueil ;
- code administrateur incorrect : message d'erreur, puis code `1234` : accès au tableau de bord ;
- accès direct à une page d'administration sans session : redirection vers la connexion ;
- déconnexion et retour à l'accueil ;
- espace client : comptes, recherche, filtre par catégorie et 8 produits ;
- sélection de produits, quantités, calcul HT / TVA / TTC et enregistrement d'une demande ;
- factures du client : statistiques, filtres payées / à payer et détail en lecture seule ;
- ajout, recherche, modification et suppression d'un client ;
- ajout, recherche et modification d'un produit ;
- stock initial, entrée rapide, ajustement exact et historique ;
- création d'une facture avec calcul du sous-total, de la TVA et du total TTC ;
- blocage en cas de stock insuffisant ;
- déduction du stock à la création, restitution à la suppression ;
- modification d'une facture avec recalcul du stock et du total ;
- passage payée / non payée depuis le détail et depuis la liste ;
- filtres Toutes / Payées / Non payées et recherche ;
- suppression d'un client : les factures restent visibles ;
- boutons d'impression et styles d'impression A4 ;
- persistance des données après rechargement ;
- affichage responsive sur ordinateur et sur mobile ;
- vérification des liens internes.

---

## 13. Scénario de démonstration pour l'oral

Voici un parcours simple pour présenter le projet en quelques minutes :

1. **Accueil** : montrer les deux cartes, Administrateur et Client. Cliquer sur **Administrateur**.
2. **Connexion** : taper d'abord un mauvais code pour montrer le message d'erreur, puis `1234`.
3. **Tableau de bord** : montrer les cartes de statistiques, le graphique, les alertes de stock.
4. **Clients** : ajouter un client « Société Démo » puis le rechercher.
5. **Produits** : ajouter un produit « Service de maintenance », prix 200 DT, stock 5.
6. **Stock** : montrer l'entrée automatique « Stock initial » dans l'historique.
7. **Facture** : créer une facture pour « Société Démo » avec 2 unités du produit. Montrer le calcul en direct : 400 DT HT, 76 DT de TVA, 476 DT TTC.
8. **Enregistrement** : montrer que le stock passe de 5 à 3.
9. **Détail** : marquer la facture comme payée, puis cliquer sur **Imprimer** et choisir **Microsoft Print to PDF**.
10. **Retour à l'accueil** puis **Client** : choisir « Société Démo », ajouter des produits, ajuster les quantités et enregistrer une demande.
11. **Mes factures** : montrer les statistiques, les filtres Payées / À payer et ouvrir le détail en lecture seule.
12. **LocalStorage** : ouvrir F12 → Application → Local Storage → `facturepro_data_v1` pour prouver que les données sont enregistrées.
13. **Responsive** : réduire la largeur de la fenêtre pour montrer le menu mobile et les cartes empilées.

### Phrases utiles pour expliquer

- « L'application est un site statique : HTML pour la structure, CSS pour la mise en forme, JavaScript pour la logique. »
- « Il n'y a pas de serveur : les données sont sérialisées en JSON et stockées dans le LocalStorage. »
- « Chaque page recharge les données avec `getDonnees()` puis les sauvegarde avec `enregistrerDonnees()`. »
- « Les calculs sont refaits à chaque saisie pour afficher le total en temps réel. »
- « Le stock est déduit à la création d'une facture et restitué à sa suppression pour garder des données cohérentes. »
- « L'impression utilise `window.print()` et une feuille de style `@media print` dédiée. »

---

## 14. Dépannage

### Les données ont disparu

Les données sont liées au navigateur et au profil utilisateur. Si le projet est ouvert dans un autre navigateur ou en navigation privée, le LocalStorage est différent. Revenir au même navigateur / profil, ou recréer les données avec le bouton de réinitialisation.

### Le bouton « Imprimer » ne fait rien

Vérifier que la page de détail est bien ouverte et que le navigateur autorise les impressions. Dans Edge, utiliser **Ctrl + P** si nécessaire.

### Les modifications ne s'affichent pas

Recharger la page avec **F5**. Les données sont enregistrées immédiatement, mais une page ouverte avant une modification dans un autre onglet peut afficher l'ancien état.

### Repartir de zéro

- Tableau de bord → **Réinitialiser les données de démonstration**.
- Ou F12 → Application → Local Storage → supprimer la clé `facturepro_data_v1` → recharger.

### Le projet doit-il être lancé avec un serveur ?

Non. Il fonctionne en double-clic sous Microsoft Edge. Live Server est simplement une alternative pratique pour le développement.
