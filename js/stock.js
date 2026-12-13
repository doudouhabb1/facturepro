/* =========================================================
   FacturePro - Gestion du stock
   Suivi des quantités, entrées, sorties et ajustements
   ========================================================= */

let donneesStock = null;
let dialogueAjustement = null;

document.addEventListener("DOMContentLoaded", initialiserStock);

function initialiserStock() {
  donneesStock = getDonnees();
  dialogueAjustement = document.getElementById("ajustement-dialog");

  document.getElementById("recherche-stock").addEventListener("input", afficherStock);
  document.getElementById("stock-body").addEventListener("click", gererActionsStock);
  document.getElementById("ajustement-form").addEventListener("submit", enregistrerAjustement);
  document.getElementById("ajustement-type").addEventListener("change", mettreAJourChampsAjustement);

  afficherTout();
}

function afficherTout() {
  afficherStatistiquesStock();
  afficherStock();
  afficherMouvements();
}

function afficherStatistiquesStock() {
  const produits = donneesStock.produits;
  const unites = produits.reduce((total, produit) => total + (Number(produit.stock) || 0), 0);
  const valeur = produits.reduce((total, produit) => total + (Number(produit.stock) || 0) * (Number(produit.prix) || 0), 0);
  const alertes = produits.filter(produit => Number(produit.stock) <= Number(produit.stockMin));

  const cartes = [
    { label: "Références suivies", valeur: produits.length, icone: "produits" },
    { label: "Unités en stock", valeur: unites, icone: "stock" },
    { label: "Valeur du stock", valeur: formatMontant(valeur), icone: "wallet" },
    { label: "Alertes de stock", valeur: alertes.length, icone: "alert" }
  ];

  document.getElementById("stock-stats").innerHTML = cartes.map(carte => `
    <div class="mini-stat">
      <span class="mini-stat-icon">${icone(carte.icone, 18)}</span>
      <div><strong>${carte.valeur}</strong><span>${carte.label}</span></div>
    </div>`).join("");

  const zoneAlerte = document.getElementById("stock-alert");
  if (alertes.length) {
    zoneAlerte.innerHTML = `
      <div class="alert-inline" style="margin-bottom: 18px;">
        ${icone("alert", 18)}
        <div><strong>${alertes.length} produit${alertes.length > 1 ? "s ont" : " a"} atteint son seuil d'alerte.</strong>
        Pensez à réapprovisionner : ${alertes.slice(0, 4).map(p => echapperHtml(p.nom)).join(", ")}${alertes.length > 4 ? "…" : ""}.</div>
      </div>`;
  } else {
    zoneAlerte.innerHTML = "";
  }
}

function afficherStock() {
  const recherche = document.getElementById("recherche-stock").value.trim().toLowerCase();
  const corps = document.getElementById("stock-body");

  const liste = [...donneesStock.produits]
    .filter(produit => [produit.nom, produit.reference, produit.categorie].join(" ").toLowerCase().includes(recherche))
    .sort((a, b) => {
      const alerteA = Number(a.stock) <= Number(a.stockMin) ? 0 : 1;
      const alerteB = Number(b.stock) <= Number(b.stockMin) ? 0 : 1;
      if (alerteA !== alerteB) return alerteA - alerteB;
      return a.nom.localeCompare(b.nom, "fr");
    });

  if (!liste.length) {
    corps.innerHTML = `
      <tr><td colspan="7">
        <div class="empty-state">
          <div class="empty-icon">${icone("stock", 24)}</div>
          <strong>${recherche ? "Aucun résultat" : "Aucun produit enregistré"}</strong>
          <p>${recherche ? "Essayez un autre mot-clé." : "Ajoutez des produits depuis la page Produits."}</p>
        </div>
      </td></tr>`;
    return;
  }

  corps.innerHTML = liste.map(produit => `
    <tr>
      <td>
        <div class="cell-user">
          <span class="avatar">${icone("produits", 17)}</span>
          <div>
            <strong>${echapperHtml(produit.nom)}</strong>
            <span>${echapperHtml(produit.reference || "—")}</span>
          </div>
        </div>
      </td>
      <td class="cell-num">${formatMontant(produit.prix)}</td>
      <td><strong>${produit.stock}</strong> unité${Number(produit.stock) > 1 ? "s" : ""}</td>
      <td>${produit.stockMin}</td>
      <td>${badgeStock(produit)}</td>
      <td>
        <div class="table-actions" style="justify-content: flex-start;">
          <button type="button" class="icon-btn small" data-action="sortie" data-id="${produit.id}" title="Retirer 1 unité" ${Number(produit.stock) <= 0 ? "disabled" : ""}>−</button>
          <button type="button" class="icon-btn small" data-action="entree" data-id="${produit.id}" title="Ajouter 1 unité">+</button>
        </div>
      </td>
      <td class="td-actions">
        <div class="table-actions">
          <button type="button" class="btn btn-light btn-sm" data-action="ajuster" data-id="${produit.id}">Ajuster</button>
        </div>
      </td>
    </tr>`).join("");
}

function afficherMouvements() {
  const corps = document.getElementById("mouvements-body");
  const compteur = document.getElementById("mouvements-count");
  const mouvements = [...donneesStock.mouvements]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 25);

  compteur.textContent = `${donneesStock.mouvements.length} mouvement${donneesStock.mouvements.length > 1 ? "s" : ""}`;

  if (!mouvements.length) {
    corps.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-state">
          <div class="empty-icon">${icone("clock", 24)}</div>
          <strong>Aucun mouvement enregistré</strong>
          <p>Les entrées et sorties de stock apparaîtront ici.</p>
        </div>
      </td></tr>`;
    return;
  }

  corps.innerHTML = mouvements.map(mouvement => {
    let badge = '<span class="badge badge-neutre">Ajustement</span>';
    let quantite = `${mouvement.quantite > 0 ? "+" : ""}${mouvement.quantite}`;
    let classe = "text-muted";

    if (mouvement.type === "entree") {
      badge = '<span class="badge badge-success">Entrée</span>';
      quantite = "+" + mouvement.quantite;
      classe = "text-success";
    } else if (mouvement.type === "sortie") {
      badge = '<span class="badge badge-info">Sortie</span>';
      quantite = "−" + mouvement.quantite;
      classe = "text-danger";
    } else if (mouvement.quantite > 0) {
      quantite = "+" + mouvement.quantite;
      classe = "text-success";
    }

    return `
      <tr>
        <td>${formatDateHeure(mouvement.date)}</td>
        <td>${echapperHtml(mouvement.produitNom || "Produit supprimé")}</td>
        <td>${badge}</td>
        <td class="${classe}" style="font-weight: 700;">${quantite}</td>
        <td class="text-muted">${echapperHtml(mouvement.note || "—")}</td>
      </tr>`;
  }).join("");
}

function gererActionsStock(evenement) {
  const bouton = evenement.target.closest("button[data-action]");
  if (!bouton) return;

  const produit = donneesStock.produits.find(p => p.id === bouton.dataset.id);
  if (!produit) return;

  const action = bouton.dataset.action;

  if (action === "ajuster") {
    ouvrirAjustement(produit);
    return;
  }

  if (action === "entree") {
    enregistrerMouvement(donneesStock, {
      produitId: produit.id, type: "entree", quantite: 1, note: "Entrée rapide"
    });
    enregistrerDonnees(donneesStock);
    afficherTout();
    afficherToast(`+1 unité pour « ${produit.nom} ».`);
    return;
  }

  if (action === "sortie") {
    if (Number(produit.stock) <= 0) {
      afficherToast(`Le stock de « ${produit.nom} » est épuisé.`, "error");
      return;
    }
    enregistrerMouvement(donneesStock, {
      produitId: produit.id, type: "sortie", quantite: 1, note: "Sortie rapide"
    });
    enregistrerDonnees(donneesStock);
    afficherTout();
    afficherToast(`−1 unité pour « ${produit.nom} ».`);
  }
}

function ouvrirAjustement(produit) {
  document.getElementById("ajustement-produit-id").value = produit.id;
  document.getElementById("ajustement-produit-nom").textContent = produit.nom;
  document.getElementById("ajustement-type").value = "entree";
  document.getElementById("ajustement-quantite").value = 1;
  document.getElementById("ajustement-note").value = "";
  mettreAJourChampsAjustement();
  dialogueAjustement.showModal();
  setTimeout(() => document.getElementById("ajustement-quantite").focus(), 60);
}

function mettreAJourChampsAjustement() {
  const id = document.getElementById("ajustement-produit-id").value;
  const produit = donneesStock.produits.find(p => p.id === id);
  const type = document.getElementById("ajustement-type").value;
  const champ = document.getElementById("ajustement-quantite");
  const libelle = document.getElementById("ajustement-quantite-label");
  const aide = document.getElementById("ajustement-help");

  if (!produit) return;

  if (type === "definir") {
    libelle.innerHTML = 'Nouvelle quantité <span class="obligatoire">*</span>';
    champ.min = "0";
    champ.value = produit.stock;
    aide.textContent = `Stock actuel : ${produit.stock} unité(s). Indiquez la quantité finale.`;
  } else {
    libelle.innerHTML = 'Quantité <span class="obligatoire">*</span>';
    champ.min = "1";
    if (Number(champ.value) === 0) champ.value = 1;
    aide.textContent = `Stock actuel : ${produit.stock} unité(s).`;
  }
}

function enregistrerAjustement(evenement) {
  evenement.preventDefault();

  const produitId = document.getElementById("ajustement-produit-id").value;
  const produit = donneesStock.produits.find(p => p.id === produitId);
  if (!produit) {
    afficherToast("Produit introuvable.", "error");
    return;
  }

  const type = document.getElementById("ajustement-type").value;
  const quantite = Number(document.getElementById("ajustement-quantite").value);
  const note = document.getElementById("ajustement-note").value.trim();

  if (!Number.isInteger(quantite) || quantite < 0 || (type !== "definir" && quantite <= 0)) {
    afficherToast("Saisissez une quantité valide (nombre entier positif).", "error");
    return;
  }

  if (type === "sortie" && quantite > Number(produit.stock)) {
    afficherToast(`Stock insuffisant : ${produit.stock} unité(s) disponible(s).`, "error");
    return;
  }

  if (type === "definir" && quantite === Number(produit.stock)) {
    afficherToast("Le stock est déjà à cette quantité.", "info");
    return;
  }

  let mouvementType = type;
  let valeur = quantite;
  let noteFinale = note;

  if (type === "definir") {
    mouvementType = "ajustement";
    valeur = quantite - Number(produit.stock);
    if (!noteFinale) noteFinale = "Mise à jour manuelle du stock";
  } else if (!noteFinale) {
    noteFinale = type === "entree" ? "Entrée de stock" : "Sortie de stock";
  }

  enregistrerMouvement(donneesStock, {
    produitId: produit.id,
    type: mouvementType,
    quantite: valeur,
    note: noteFinale
  });

  enregistrerDonnees(donneesStock);
  dialogueAjustement.close();
  afficherTout();
  afficherToast("Stock mis à jour avec succès.");
}
