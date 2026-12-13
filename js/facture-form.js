/* =========================================================
   FacturePro - Création et modification d'une facture
   ========================================================= */

let donneesFormulaire = null;
let factureExistante = null;
let modeEdition = false;
let disponibilites = {};
let soumissionEnCours = false;

document.addEventListener("DOMContentLoaded", initialiserFormulaire);

function initialiserFormulaire() {
  donneesFormulaire = getDonnees();

  const parametres = new URLSearchParams(window.location.search);
  const id = parametres.get("id");

  if (id) {
    factureExistante = donneesFormulaire.factures.find(f => f.id === id) || null;
    if (!factureExistante) {
      afficherToast("Cette facture est introuvable.", "error");
      setTimeout(() => window.location.href = "factures.html", 1200);
      return;
    }
    modeEdition = true;
  }

  const formulaire = document.getElementById("facture-form");
  formulaire.addEventListener("submit", enregistrerFacture);

  document.getElementById("btn-ajouter-ligne").addEventListener("click", () => ajouterLigne());
  document.getElementById("btn-ajouter-ligne-2").addEventListener("click", () => ajouterLigne());
  document.getElementById("facture-tva").addEventListener("input", calculerTotauxAffiches);
  document.getElementById("facture-date").addEventListener("change", () => {
    if (!modeEdition) {
      const date = document.getElementById("facture-date").value;
      document.getElementById("facture-numero").textContent = prochainNumeroFacture(donneesFormulaire.factures, date);
    }
  });

  const conteneur = document.getElementById("lignes-container");
  conteneur.addEventListener("input", evenement => {
    if (evenement.target.matches(".ligne-prix, .ligne-qte")) calculerTotauxAffiches();
  });
  conteneur.addEventListener("change", evenement => {
    if (evenement.target.matches(".ligne-select")) changerProduit(evenement.target);
  });
  conteneur.addEventListener("click", evenement => {
    const bouton = evenement.target.closest(".btn-suppr-ligne");
    if (!bouton) return;
    bouton.closest(".ligne").remove();
    majEtatLignes();
    calculerTotauxAffiches();
  });

  disponibilites = calculerDisponibilites();
  remplirEntete();
  remplirClients();
  afficherAlerteClients();

  if (modeEdition) {
    document.getElementById("facture-client").value = factureExistante.clientId || "";
    document.getElementById("facture-date").value = factureExistante.date || dateISO();
    document.getElementById("facture-echeance").value = factureExistante.echeance || ajouterJours(factureExistante.date, 30);
    document.getElementById("facture-tva").value = factureExistante.tvaTaux;
    document.getElementById("facture-notes").value = factureExistante.notes || "";
    document.getElementById("facture-numero").textContent = factureExistante.numero;
    (factureExistante.lignes || []).forEach(ligne => ajouterLigne(ligne));
  } else {
    const aujourdhui = dateISO();
    document.getElementById("facture-date").value = aujourdhui;
    document.getElementById("facture-echeance").value = ajouterJours(aujourdhui, 30);
    document.getElementById("facture-tva").value = TVA_DEFAUT;
    document.getElementById("facture-numero").textContent = prochainNumeroFacture(donneesFormulaire.factures, aujourdhui);
    ajouterLigne();
    ajouterLigne();
  }

  majEtatLignes();
  calculerTotauxAffiches();
}

function remplirEntete() {
  const titre = document.getElementById("form-title");
  const sousTitre = document.getElementById("form-subtitle");

  if (modeEdition) {
    titre.textContent = "Modifier la facture";
    sousTitre.textContent = `Facture ${factureExistante.numero} — ${factureExistante.clientNom}`;
    document.title = `Modifier ${factureExistante.numero} - FacturePro`;
  } else {
    titre.textContent = "Nouvelle facture";
    sousTitre.textContent = "Sélectionnez un client et ajoutez vos articles.";
    document.title = "Nouvelle facture - FacturePro";
  }
}

function remplirClients() {
  const select = document.getElementById("facture-client");
  const clients = [...donneesFormulaire.clients].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  let options = '<option value="">— Sélectionner un client —</option>';
  options += clients.map(client =>
    `<option value="${client.id}">${echapperHtml(client.nom)}${client.ville ? " — " + echapperHtml(client.ville) : ""}</option>`
  ).join("");

  if (modeEdition && factureExistante.clientId && !clients.some(c => c.id === factureExistante.clientId)) {
    options += `<option value="${factureExistante.clientId}">${echapperHtml(factureExistante.clientNom)} (client supprimé)</option>`;
  }

  select.innerHTML = options;
}

function afficherAlerteClients() {
  const hint = document.getElementById("client-hint");
  const boutonsEnvoi = document.querySelectorAll('button[form="facture-form"]');
  const clientExiste = donneesFormulaire.clients.length > 0;

  if (!clientExiste && !(modeEdition && factureExistante.clientId)) {
    hint.innerHTML = '<span class="text-danger">Aucun client enregistré. <a href="clients.html">Ajoutez un client</a> avant de créer une facture.</span>';
    boutonsEnvoi.forEach(bouton => bouton.disabled = true);
  } else {
    hint.innerHTML = 'Gérez vos clients depuis la page <a href="clients.html">Clients</a>.';
    boutonsEnvoi.forEach(bouton => bouton.disabled = false);
  }
}

function calculerDisponibilites() {
  const map = {};
  donneesFormulaire.produits.forEach(produit => { map[produit.id] = Number(produit.stock) || 0; });
  if (modeEdition) {
    (factureExistante.lignes || []).forEach(ligne => {
      if (map[ligne.produitId] !== undefined) map[ligne.produitId] += Number(ligne.quantite) || 0;
    });
  }
  return map;
}

function optionsProduits(ligne) {
  const produits = [...donneesFormulaire.produits].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  let options = produits.map(produit => {
    const dispo = disponibilites[produit.id] !== undefined ? disponibilites[produit.id] : produit.stock;
    return `<option value="${produit.id}" ${ligne && ligne.produitId === produit.id ? "selected" : ""}>${echapperHtml(produit.nom)} (stock : ${dispo})</option>`;
  }).join("");

  let html = '<option value="">— Choisir un produit —</option>' + options;

  if (ligne && ligne.produitId && !produits.some(p => p.id === ligne.produitId)) {
    html += `<option value="${ligne.produitId}" selected>${echapperHtml(ligne.designation)} (hors catalogue)</option>`;
  }

  return html;
}

function ajouterLigne(ligne = null) {
  const conteneur = document.getElementById("lignes-container");
  const messageVide = conteneur.querySelector(".lignes-vide");
  if (messageVide) messageVide.remove();

  const element = document.createElement("div");
  element.className = "ligne";
  element.innerHTML = `
    <div class="ligne-produit">
      <select class="ligne-select" aria-label="Produit">${optionsProduits(ligne)}</select>
      <small class="stock-info"></small>
    </div>
    <input type="text" class="ligne-designation" aria-label="Désignation" placeholder="Désignation"
      value="${ligne ? echapperHtml(ligne.designation) : ""}">
    <input type="number" class="ligne-prix" aria-label="Prix unitaire" min="0" step="0.01" placeholder="0,00"
      value="${ligne ? Number(ligne.prixUnitaire) || 0 : ""}">
    <input type="number" class="ligne-qte" aria-label="Quantité" min="1" step="1"
      value="${ligne ? Number(ligne.quantite) || 1 : 1}">
    <span class="ligne-total">0,00 ${DEVISE}</span>
    <button type="button" class="icon-btn small danger btn-suppr-ligne" title="Retirer la ligne" aria-label="Retirer la ligne">${icone("trash", 16)}</button>`;

  conteneur.appendChild(element);

  const select = element.querySelector(".ligne-select");
  if (select.value) {
    const produit = donneesFormulaire.produits.find(p => p.id === select.value);
    if (produit) {
      const info = element.querySelector(".stock-info");
      const dispo = disponibilites[produit.id] !== undefined ? disponibilites[produit.id] : produit.stock;
      info.textContent = `Stock disponible : ${dispo} unité${dispo > 1 ? "s" : ""}`;
    }
  }

  majEtatLignes();
  calculerTotauxAffiches();
}

function majEtatLignes() {
  const conteneur = document.getElementById("lignes-container");
  if (!conteneur.querySelector(".ligne")) {
    conteneur.innerHTML = '<div class="lignes-vide">Aucun article. Cliquez sur « Ajouter une ligne » pour commencer.</div>';
  }
}

function changerProduit(select) {
  const ligne = select.closest(".ligne");
  const produit = donneesFormulaire.produits.find(p => p.id === select.value);
  const info = ligne.querySelector(".stock-info");
  const champPrix = ligne.querySelector(".ligne-prix");
  const champDesignation = ligne.querySelector(".ligne-designation");
  const champQuantite = ligne.querySelector(".ligne-qte");

  if (!produit) {
    info.textContent = "";
    champPrix.value = "";
    champDesignation.value = "";
    calculerTotauxAffiches();
    return;
  }

  champDesignation.value = produit.nom;
  champPrix.value = produit.prix;
  if (!Number(champQuantite.value) || Number(champQuantite.value) <= 0) champQuantite.value = 1;

  const dispo = disponibilites[produit.id] !== undefined ? disponibilites[produit.id] : produit.stock;
  info.textContent = `Stock disponible : ${dispo} unité${dispo > 1 ? "s" : ""}`;
  info.classList.toggle("text-danger", dispo <= 0);
  calculerTotauxAffiches();
}

function calculerTotauxAffiches() {
  let sousTotal = 0;

  document.querySelectorAll("#lignes-container .ligne").forEach(ligne => {
    const prix = Number(ligne.querySelector(".ligne-prix").value) || 0;
    const quantite = Number(ligne.querySelector(".ligne-qte").value) || 0;
    const total = arrondi(prix * quantite);
    ligne.querySelector(".ligne-total").textContent = formatMontant(total);
    sousTotal += total;
  });

  sousTotal = arrondi(sousTotal);
  const taux = Number(document.getElementById("facture-tva").value) || 0;
  const tva = arrondi(sousTotal * taux / 100);
  const total = arrondi(sousTotal + tva);

  document.getElementById("resume-sous-total").textContent = formatMontant(sousTotal);
  document.getElementById("resume-tva-label").textContent = `TVA (${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(taux)} %)`;
  document.getElementById("resume-tva").textContent = formatMontant(tva);
  document.getElementById("resume-total").textContent = formatMontant(total);
}

function ancienneQuantite(produitId) {
  if (!modeEdition) return 0;
  return (factureExistante.lignes || [])
    .filter(ligne => ligne.produitId === produitId)
    .reduce((total, ligne) => total + (Number(ligne.quantite) || 0), 0);
}

function enregistrerFacture(evenement) {
  evenement.preventDefault();
  if (soumissionEnCours) return;

  const clientId = document.getElementById("facture-client").value;
  let client = donneesFormulaire.clients.find(c => c.id === clientId);
  if (!client && modeEdition && clientId === factureExistante.clientId) {
    client = { id: clientId, nom: factureExistante.clientNom, ...(factureExistante.clientInfo || {}) };
  }
  if (!client) {
    afficherToast("Veuillez sélectionner un client.", "error");
    return;
  }

  const dateFacture = document.getElementById("facture-date").value;
  const echeance = document.getElementById("facture-echeance").value;
  if (!dateFacture) {
    afficherToast("La date de la facture est obligatoire.", "error");
    return;
  }
  if (!echeance) {
    afficherToast("La date d'échéance est obligatoire.", "error");
    return;
  }
  if (echeance < dateFacture) {
    afficherToast("La date d'échéance ne peut pas être avant la date de facture.", "error");
    return;
  }

  const tauxSaisi = document.getElementById("facture-tva").value;
  const tauxTva = tauxSaisi === "" ? 0 : Number(tauxSaisi);
  if (!Number.isFinite(tauxTva) || tauxTva < 0 || tauxTva > 100) {
    afficherToast("Le taux de TVA doit être compris entre 0 et 100.", "error");
    return;
  }

  const lignes = [];
  const rangees = [...document.querySelectorAll("#lignes-container .ligne")];
  let messageErreur = "";

  rangees.forEach(ligne => {
    if (messageErreur) return;

    const produitId = ligne.querySelector(".ligne-select").value;
    const designation = ligne.querySelector(".ligne-designation").value.trim();
    const prixTexte = ligne.querySelector(".ligne-prix").value;
    const quantiteTexte = ligne.querySelector(".ligne-qte").value;

    if (!produitId && !designation && prixTexte === "") return;

    if (!produitId) {
      messageErreur = "Sélectionnez un produit sur chaque ligne (ou supprimez la ligne vide).";
      return;
    }
    if (!designation) {
      messageErreur = "La désignation de chaque article est obligatoire.";
      return;
    }

    const prixUnitaire = Number(prixTexte === "" ? 0 : prixTexte);
    const quantite = Number(quantiteTexte);

    if (!Number.isFinite(prixUnitaire) || prixUnitaire < 0) {
      messageErreur = "Le prix unitaire doit être un nombre positif.";
      return;
    }
    if (!Number.isInteger(quantite) || quantite <= 0) {
      messageErreur = "La quantité doit être un nombre entier supérieur à zéro.";
      return;
    }

    lignes.push({
      produitId,
      designation,
      prixUnitaire: arrondi(prixUnitaire),
      quantite,
      total: arrondi(prixUnitaire * quantite)
    });
  });

  if (messageErreur) {
    afficherToast(messageErreur, "error");
    return;
  }
  if (!lignes.length) {
    afficherToast("Ajoutez au moins un article à la facture.", "error");
    return;
  }

  const demandeParProduit = {};
  lignes.forEach(ligne => {
    if (!donneesFormulaire.produits.some(p => p.id === ligne.produitId)) return;
    demandeParProduit[ligne.produitId] = (demandeParProduit[ligne.produitId] || 0) + ligne.quantite;
  });

  for (const produitId of Object.keys(demandeParProduit)) {
    const produit = donneesFormulaire.produits.find(p => p.id === produitId);
    const disponible = Number(produit.stock) + ancienneQuantite(produitId);
    const demande = demandeParProduit[produitId];
    if (demande > disponible) {
      afficherToast(`Stock insuffisant pour « ${produit.nom} » : ${disponible} disponible(s), ${demande} demandé(s).`, "error");
      return;
    }
  }

  soumissionEnCours = true;
  const totaux = calculerTotaux(lignes, tauxTva);
  const maintenant = new Date().toISOString();
  const clientInfo = {
    nom: client.nom,
    contact: client.contact || "",
    email: client.email || "",
    telephone: client.telephone || "",
    adresse: client.adresse || "",
    ville: client.ville || ""
  };
  const notes = document.getElementById("facture-notes").value.trim();

  let facture;
  if (modeEdition) {
    restaurerStockFacture(donneesFormulaire, factureExistante.id);
    facture = factureExistante;
    Object.assign(facture, {
      clientId,
      clientNom: client.nom,
      clientInfo,
      date: dateFacture,
      echeance,
      lignes,
      tvaTaux: tauxTva,
      sousTotal: totaux.sousTotal,
      tva: totaux.tva,
      total: totaux.total,
      notes
    });
  } else {
    facture = {
      id: uid("fac"),
      numero: prochainNumeroFacture(donneesFormulaire.factures, dateFacture),
      clientId,
      clientNom: client.nom,
      clientInfo,
      date: dateFacture,
      echeance,
      lignes,
      tvaTaux: tauxTva,
      sousTotal: totaux.sousTotal,
      tva: totaux.tva,
      total: totaux.total,
      statut: "non_payee",
      datePaiement: "",
      notes,
      dateCreation: maintenant
    };
    donneesFormulaire.factures.push(facture);
  }

  lignes.forEach(ligne => {
    const produit = donneesFormulaire.produits.find(p => p.id === ligne.produitId);
    if (!produit) return;
    produit.stock = arrondi(produit.stock - ligne.quantite);
    donneesFormulaire.mouvements.push({
      id: uid("mv"),
      produitId: produit.id,
      produitNom: produit.nom,
      type: "sortie",
      quantite: ligne.quantite,
      note: `Facture ${facture.numero}`,
      factureId: facture.id,
      date: maintenant
    });
  });

  enregistrerDonnees(donneesFormulaire);
  window.location.href = `facture-detail.html?id=${encodeURIComponent(facture.id)}&enregistree=1`;
}
