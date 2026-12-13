/* =========================================================
   FacturePro - Noyau commun
   Données, utilitaires, navigation, notifications
   ========================================================= */

const STORAGE_KEY = "facturepro_data_v1";
const DEVISE = "DT";
const TVA_DEFAUT = 19;

/* Informations affichées sur les factures imprimées */
const ENTREPRISE = {
  nom: "FacturePro SARL",
  adresse: "12 avenue Habib Bourguiba",
  ville: "1000 Tunis",
  email: "contact@facturepro.tn",
  telephone: "+216 71 000 000",
  matricule: "MF : 1234567/A/M/000"
};

/* ---------- Utilitaires généraux ---------- */
function uid(prefixe = "id") {
  return prefixe + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function arrondi(nombre) {
  return Math.round((Number(nombre) || 0) * 100) / 100;
}

function dateISO(date = new Date()) {
  const d = new Date(date);
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

function ajouterJours(dateIso, jours) {
  const d = new Date(dateIso + "T12:00:00");
  d.setDate(d.getDate() + Number(jours));
  return dateISO(d);
}

function formatMontant(nombre) {
  const valeur = Number(nombre) || 0;
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valeur) + " " + DEVISE;
}

function formatDate(dateIso) {
  if (!dateIso) return "—";
  const parties = String(dateIso).slice(0, 10).split("-");
  if (parties.length !== 3) return "—";
  return `${parties[2]}/${parties[1]}/${parties[0]}`;
}

function formatDateHeure(dateIso) {
  if (!dateIso) return "—";
  const d = new Date(dateIso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR") + " à " +
    d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function echapperHtml(valeur) {
  return String(valeur === undefined || valeur === null ? "" : valeur)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function initiales(nom) {
  return String(nom || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(mot => mot.charAt(0))
    .join("")
    .toUpperCase();
}

function factureEnRetard(facture) {
  return facture.statut !== "payee" && facture.echeance && facture.echeance < dateISO();
}

function calculerTotaux(lignes, tauxTva) {
  const sousTotal = arrondi(lignes.reduce(
    (total, ligne) => total + (Number(ligne.prixUnitaire) || 0) * (Number(ligne.quantite) || 0),
    0
  ));
  const tva = arrondi(sousTotal * (Number(tauxTva) || 0) / 100);
  return { sousTotal, tva, total: arrondi(sousTotal + tva) };
}

function prochainNumeroFacture(factures, dateFacture) {
  const annee = String(dateFacture || dateISO()).slice(0, 4);
  let maximum = 0;
  factures.forEach(facture => {
    const resultat = /^FAC-(\d{4})-(\d+)$/.exec(facture.numero || "");
    if (resultat && resultat[1] === annee) {
      maximum = Math.max(maximum, parseInt(resultat[2], 10));
    }
  });
  return `FAC-${annee}-${String(maximum + 1).padStart(4, "0")}`;
}

function badgeStatut(statut) {
  return statut === "payee"
    ? '<span class="badge badge-success">Payée</span>'
    : '<span class="badge badge-warning">Non payée</span>';
}

function badgeStock(produit) {
  if (Number(produit.stock) <= 0) return '<span class="badge badge-danger">Rupture</span>';
  if (Number(produit.stock) <= Number(produit.stockMin)) return '<span class="badge badge-warning">Stock bas</span>';
  return '<span class="badge badge-success">Disponible</span>';
}

/* ---------- Icônes SVG ---------- */
const ICONES = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  clients: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  produits: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  stock: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  factures: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  trending: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3v4a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V5"/><path d="M18 12a2 2 0 0 0 0 4h3v-4Z"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  creditCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'
};

function icone(nom, taille = 18) {
  const contenu = ICONES[nom] || "";
  return `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenu}</svg>`;
}

/* ---------- Profils et session ---------- */
const ROLE_KEY = "facturepro_role";
const CLIENT_KEY = "facturepro_client_id";
const DEMANDES_KEY = "facturepro_demandes_v1";
const CODE_ADMIN = "1234";

function roleActuel() {
  try {
    return sessionStorage.getItem(ROLE_KEY) || "";
  } catch (erreur) {
    return "";
  }
}

function estAdmin() {
  return roleActuel() === "admin";
}

function definirRole(role) {
  try {
    sessionStorage.setItem(ROLE_KEY, role);
  } catch (erreur) {
    /* sessionStorage indisponible : le site reste utilisable en lecture */
  }
}

function deconnecter() {
  try {
    sessionStorage.removeItem(ROLE_KEY);
    sessionStorage.removeItem(CLIENT_KEY);
  } catch (erreur) {
    /* rien à nettoyer */
  }
  window.location.href = "index.html";
}

function clientActif() {
  return localStorage.getItem(CLIENT_KEY) || "";
}

function definirClientActif(id) {
  localStorage.setItem(CLIENT_KEY, id);
}

function lireDemandes() {
  const brut = localStorage.getItem(DEMANDES_KEY);
  if (!brut) return [];
  try {
    const demandes = JSON.parse(brut);
    return Array.isArray(demandes) ? demandes : [];
  } catch (erreur) {
    return [];
  }
}

function enregistrerDemandes(demandes) {
  localStorage.setItem(DEMANDES_KEY, JSON.stringify(demandes));
}

/* ---------- Stockage local ---------- */
function donneesVides() {
  return { clients: [], produits: [], factures: [], mouvements: [] };
}

function getDonnees() {
  const brut = localStorage.getItem(STORAGE_KEY);
  if (brut) {
    try {
      const d = JSON.parse(brut);
      return {
        clients: Array.isArray(d.clients) ? d.clients : [],
        produits: Array.isArray(d.produits) ? d.produits : [],
        factures: Array.isArray(d.factures) ? d.factures : [],
        mouvements: Array.isArray(d.mouvements) ? d.mouvements : []
      };
    } catch (erreur) {
      console.warn("Données illisibles, réinitialisation.", erreur);
    }
  }
  const demo = donneesDemo();
  enregistrerDonnees(demo);
  return demo;
}

function enregistrerDonnees(donnees) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(donnees));
}

function reinitialiserDonnees() {
  localStorage.removeItem(STORAGE_KEY);
  window.location.reload();
}

function restaurerStockFacture(donnees, factureId) {
  const mouvements = donnees.mouvements.filter(
    m => m.factureId === factureId && m.type === "sortie"
  );
  mouvements.forEach(mouvement => {
    const produit = donnees.produits.find(p => p.id === mouvement.produitId);
    if (produit) produit.stock = arrondi(produit.stock + mouvement.quantite);
  });
  donnees.mouvements = donnees.mouvements.filter(m => m.factureId !== factureId);
}

function enregistrerMouvement(donnees, options) {
  const produit = donnees.produits.find(p => p.id === options.produitId);
  if (!produit) return null;
  const quantite = Number(options.quantite) || 0;
  if (options.type === "entree") produit.stock += quantite;
  else if (options.type === "sortie") produit.stock = Math.max(0, produit.stock - quantite);
  else produit.stock = Math.max(0, produit.stock + quantite);

  const mouvement = {
    id: uid("mv"),
    produitId: produit.id,
    produitNom: produit.nom,
    type: options.type,
    quantite,
    note: options.note || "",
    factureId: options.factureId || null,
    date: new Date().toISOString()
  };
  donnees.mouvements.push(mouvement);
  return mouvement;
}

/* ---------- Données de démonstration ---------- */
function donneesDemo() {
  const maintenant = new Date();
  const compteurs = {};

  function datePassee(moisEnArriere, jour) {
    const cible = new Date(maintenant.getFullYear(), maintenant.getMonth() - moisEnArriere, Math.min(jour, 28), 12);
    if (cible > maintenant) return dateISO(maintenant);
    return dateISO(cible);
  }

  function datePaiementDemo(dateFacture, payee) {
    if (!payee) return "";
    const d = new Date(dateFacture + "T12:00:00");
    d.setDate(d.getDate() + 4);
    return dateISO(d > maintenant ? maintenant : d);
  }

  const clients = [
    {
      id: "cli_demo1", nom: "Atelier Nova", contact: "Sami Ben Youssef",
      email: "contact@ateliernova.tn", telephone: "+216 71 234 567",
      adresse: "12 rue du Lac", ville: "Tunis", dateCreation: new Date(datePassee(8, 10) + "T09:00:00").toISOString()
    },
    {
      id: "cli_demo2", nom: "Rania Trabelsi", contact: "",
      email: "rania.trabelsi@gmail.com", telephone: "+216 98 765 432",
      adresse: "5 avenue de la Marsa", ville: "La Marsa", dateCreation: new Date(datePassee(7, 18) + "T09:00:00").toISOString()
    },
    {
      id: "cli_demo3", nom: "Cabinet Horizon", contact: "Mehdi Kacem",
      email: "contact@horizon.tn", telephone: "+216 73 456 789",
      adresse: "8 boulevard du Sud", ville: "Sousse", dateCreation: new Date(datePassee(6, 4) + "T09:00:00").toISOString()
    },
    {
      id: "cli_demo4", nom: "TechLine SARL", contact: "Nadia Gharbi",
      email: "achats@techline.tn", telephone: "+216 71 987 654",
      adresse: "22 route de Gremda", ville: "Sfax", dateCreation: new Date(datePassee(5, 22) + "T09:00:00").toISOString()
    },
    {
      id: "cli_demo5", nom: "Inès Khelifi", contact: "",
      email: "ines.khelifi@outlook.com", telephone: "+216 96 321 654",
      adresse: "3 rue des Jasmins", ville: "Bizerte", dateCreation: new Date(datePassee(4, 12) + "T09:00:00").toISOString()
    }
  ];

  const produits = [
    { id: "prod_demo1", nom: "Ordinateur portable ProBook", reference: "ORD-001", categorie: "Informatique", prix: 1250, stock: 18, stockMin: 5, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo2", nom: "Écran 27 pouces", reference: "ECR-027", categorie: "Périphériques", prix: 420, stock: 24, stockMin: 6, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo3", nom: "Clavier mécanique", reference: "CLA-010", categorie: "Accessoires", prix: 95, stock: 35, stockMin: 10, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo4", nom: "Souris sans fil", reference: "SOU-005", categorie: "Accessoires", prix: 45, stock: 40, stockMin: 10, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo5", nom: "Imprimante laser", reference: "IMP-200", categorie: "Informatique", prix: 680, stock: 8, stockMin: 3, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo6", nom: "Câble HDMI 2 m", reference: "CAB-HDMI", categorie: "Accessoires", prix: 25, stock: 60, stockMin: 15, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo7", nom: "Casque Bluetooth", reference: "CAS-100", categorie: "Accessoires", prix: 160, stock: 12, stockMin: 4, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() },
    { id: "prod_demo8", nom: "Webcam HD", reference: "WEB-1080", categorie: "Périphériques", prix: 120, stock: 3, stockMin: 5, dateCreation: new Date(datePassee(8, 5) + "T09:00:00").toISOString() }
  ];

  const mouvements = produits.map(produit => ({
    id: uid("mv"), produitId: produit.id, produitNom: produit.nom,
    type: "entree", quantite: produit.stock, note: "Stock initial",
    factureId: null, date: new Date(datePassee(8, 5) + "T08:00:00").toISOString()
  }));

  const factures = [];

  function creerFactureDemo(clientId, date, articles, payee, notes = "") {
    const client = clients.find(c => c.id === clientId);
    const lignes = articles.map(([produitId, quantite]) => {
      const produit = produits.find(p => p.id === produitId);
      return {
        produitId: produit.id,
        designation: produit.nom,
        prixUnitaire: produit.prix,
        quantite,
        total: arrondi(produit.prix * quantite)
      };
    });
    const totaux = calculerTotaux(lignes, TVA_DEFAUT);
    const annee = date.slice(0, 4);
    compteurs[annee] = (compteurs[annee] || 0) + 1;
    const numero = `FAC-${annee}-${String(compteurs[annee]).padStart(4, "0")}`;
    const facture = {
      id: uid("fac"), numero, clientId,
      clientNom: client.nom,
      clientInfo: {
        nom: client.nom, contact: client.contact, email: client.email,
        telephone: client.telephone, adresse: client.adresse, ville: client.ville
      },
      date,
      echeance: ajouterJours(date, 30),
      lignes,
      tvaTaux: TVA_DEFAUT,
      sousTotal: totaux.sousTotal,
      tva: totaux.tva,
      total: totaux.total,
      statut: payee ? "payee" : "non_payee",
      datePaiement: datePaiementDemo(date, payee),
      notes,
      dateCreation: new Date(date + "T10:00:00").toISOString()
    };
    factures.push(facture);

    lignes.forEach(ligne => {
      const produit = produits.find(p => p.id === ligne.produitId);
      produit.stock -= ligne.quantite;
      mouvements.push({
        id: uid("mv"), produitId: produit.id, produitNom: produit.nom,
        type: "sortie", quantite: ligne.quantite, note: `Facture ${numero}`,
        factureId: facture.id, date: new Date(date + "T11:00:00").toISOString()
      });
    });
  }

  creerFactureDemo("cli_demo1", datePassee(5, 8), [["prod_demo1", 2], ["prod_demo6", 2]], true);
  creerFactureDemo("cli_demo2", datePassee(4, 12), [["prod_demo3", 3], ["prod_demo4", 2]], true);
  creerFactureDemo("cli_demo3", datePassee(3, 6), [["prod_demo1", 1], ["prod_demo2", 1]], false, "Paiement par virement bancaire.");
  creerFactureDemo("cli_demo4", datePassee(2, 15), [["prod_demo5", 4], ["prod_demo6", 2]], true);
  creerFactureDemo("cli_demo5", datePassee(1, 10), [["prod_demo2", 1], ["prod_demo3", 1], ["prod_demo7", 2]], false);
  creerFactureDemo("cli_demo1", datePassee(0, 2), [["prod_demo1", 2], ["prod_demo4", 2]], true, "Livraison effectuée.");

  return { clients, produits, factures, mouvements };
}

/* ---------- Interface commune ---------- */
const PAGES_NAV = [
  { id: "dashboard", fichier: "dashboard.html", titre: "Tableau de bord", icone: "dashboard" },
  { id: "clients", fichier: "clients.html", titre: "Clients", icone: "clients" },
  { id: "produits", fichier: "produits.html", titre: "Produits", icone: "produits" },
  { id: "stock", fichier: "stock.html", titre: "Stock", icone: "stock" },
  { id: "factures", fichier: "factures.html", titre: "Factures", icone: "factures" }
];

function afficherToast(message, type = "success") {
  let conteneur = document.getElementById("toast-container");
  if (!conteneur) {
    conteneur = document.createElement("div");
    conteneur.id = "toast-container";
    conteneur.className = "toast-container";
    document.body.appendChild(conteneur);
  }
  const icones = { success: "check", error: "alert", info: "clock" };
  const element = document.createElement("div");
  element.className = `toast toast-${type}`;
  element.innerHTML = `<span class="toast-icon">${icone(icones[type] || "check", 18)}</span><span>${echapperHtml(message)}</span>`;
  conteneur.appendChild(element);
  setTimeout(() => {
    element.classList.add("sortie");
    setTimeout(() => element.remove(), 250);
  }, 3200);
}

function confirmer(message, titre = "Confirmation", texteOk = "Supprimer") {
  return new Promise(resolve => {
    const dialogue = document.createElement("dialog");
    dialogue.className = "modal confirm-modal";
    dialogue.innerHTML = `
      <div class="confirm-icon">${icone("alert", 26)}</div>
      <h3>${echapperHtml(titre)}</h3>
      <p>${echapperHtml(message)}</p>
      <div class="confirm-actions">
        <button type="button" class="btn btn-light" data-non>Annuler</button>
        <button type="button" class="btn btn-danger" data-oui>${echapperHtml(texteOk)}</button>
      </div>`;
    document.body.appendChild(dialogue);
    let choix = false;
    dialogue.querySelector("[data-oui]").addEventListener("click", () => { choix = true; dialogue.close(); });
    dialogue.querySelector("[data-non]").addEventListener("click", () => dialogue.close());
    dialogue.addEventListener("cancel", evenement => { evenement.preventDefault(); dialogue.close(); });
    dialogue.addEventListener("close", () => { dialogue.remove(); resolve(choix); });
    dialogue.showModal();
  });
}

function initialiserInterface() {
  if (document.body.dataset.prive === "admin" && !estAdmin()) {
    window.location.replace("admin-login.html");
    return;
  }

  const barreLaterale = document.getElementById("sidebar");
  if (barreLaterale) {
    const page = document.body.dataset.page;
    const donnees = getDonnees();
    const nonPayees = donnees.factures.filter(f => f.statut === "non_payee").length;

    barreLaterale.innerHTML = `
      <a class="brand" href="dashboard.html">
        <span class="brand-mark">F</span>
        <span class="brand-text"><strong>FacturePro</strong><small>Gestion de facturation</small></span>
      </a>
      <div class="nav-label">Navigation</div>
      <nav class="nav">
        ${PAGES_NAV.map(lien => `
          <a class="nav-link ${lien.id === page ? "active" : ""}" href="${lien.fichier}">
            ${icone(lien.icone, 19)}
            <span>${lien.titre}</span>
            ${lien.id === "factures" && nonPayees ? `<span class="nav-badge">${nonPayees}</span>` : ""}
          </a>`).join("")}
      </nav>
      <div class="sidebar-foot">
        <a class="nav-link" href="index.html">${icone("home", 19)}<span>Accueil</span></a>
        <button type="button" class="nav-link nav-link-bouton" id="btn-deconnexion">${icone("logout", 19)}<span>Déconnexion</span></button>
        <div class="storage-card">
          <span class="storage-icon">${icone("check", 16)}</span>
          <div><strong>Données locales</strong><span>Enregistrées dans ce navigateur</span></div>
        </div>
        <p class="sidebar-copy">FacturePro v1.0</p>
      </div>`;

    const boutonMenu = document.getElementById("menu-btn");
    const fond = document.getElementById("sidebar-backdrop");
    if (boutonMenu) {
      boutonMenu.innerHTML = icone("menu", 22);
      boutonMenu.addEventListener("click", () => document.body.classList.toggle("menu-ouvert"));
    }
    if (fond) fond.addEventListener("click", () => document.body.classList.remove("menu-ouvert"));
    barreLaterale.querySelectorAll("a").forEach(lien => {
      lien.addEventListener("click", () => document.body.classList.remove("menu-ouvert"));
    });

    const boutonDeconnexion = barreLaterale.querySelector("#btn-deconnexion");
    if (boutonDeconnexion) {
      boutonDeconnexion.addEventListener("click", deconnecter);
    }

    const etiquetteDate = document.getElementById("today-label");
    if (etiquetteDate) {
      etiquetteDate.textContent = new Intl.DateTimeFormat("fr-FR", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
      }).format(new Date());
    }
  }

  document.querySelectorAll(".search-box").forEach(zone => {
    if (!zone.querySelector("svg")) zone.insertAdjacentHTML("afterbegin", icone("search", 17));
  });

  document.addEventListener("click", evenement => {
    const bouton = evenement.target.closest("[data-close]");
    if (bouton) {
      const dialogue = bouton.closest("dialog");
      if (dialogue) dialogue.close();
    }
    const dialogue = evenement.target.closest("dialog.modal");
    if (dialogue && evenement.target === dialogue) dialogue.close();
  });
}

document.addEventListener("DOMContentLoaded", initialiserInterface);
