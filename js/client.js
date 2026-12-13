/* =========================================================
   FacturePro - Espace client
   Produits, sélection, demandes et factures du client
   ========================================================= */

const PANIERS_KEY = "facturepro_paniers_v1";

let donneesClient = null;
let idClient = "";
let panier = [];
let ongletActif = "produits";
let filtreFactures = "toutes";
let rechercheProduits = "";
let categorieChoisie = "";
let rechercheFactures = "";

document.addEventListener("DOMContentLoaded", initialiserEspaceClient);

function initialiserEspaceClient() {
  donneesClient = getDonnees();

  idClient = clientActif();
  if (!donneesClient.clients.some(client => client.id === idClient)) {
    idClient = donneesClient.clients.length ? donneesClient.clients[0].id : "";
  }
  if (idClient) definirClientActif(idClient);

  remplirSelecteurClient();
  remplirFiltreCategories();
  chargerPanier();
  brancherEvenements();
  rendreTout();

  const hash = window.location.hash.replace("#", "");
  changerOnglet(["produits", "selection", "factures"].includes(hash) ? hash : "produits", false);
}

/* ---------- Utilitaires ---------- */
function normaliser(texte) {
  return String(texte === undefined || texte === null ? "" : texte)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function borner(valeur, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, valeur));
}

function produitParId(id) {
  return donneesClient.produits.find(produit => produit.id === id) || null;
}

function stockProduit(produit) {
  return Math.max(0, Number(produit && produit.stock) || 0);
}

function clientCourant() {
  return donneesClient.clients.find(client => client.id === idClient) || null;
}

function facturesDuClient() {
  return donneesClient.factures
    .filter(facture => facture.clientId === idClient)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function sommeTotaux(factures) {
  return arrondi(factures.reduce((total, facture) => total + (Number(facture.total) || 0), 0));
}

/* ---------- Identité du client ---------- */
function remplirSelecteurClient() {
  const select = document.getElementById("choix-client");
  if (!select) return;

  if (!donneesClient.clients.length) {
    select.innerHTML = '<option value="">Aucun client enregistré</option>';
    select.disabled = true;
    return;
  }

  select.innerHTML = donneesClient.clients
    .slice()
    .sort((a, b) => String(a.nom).localeCompare(String(b.nom), "fr"))
    .map(client => `
      <option value="${client.id}" ${client.id === idClient ? "selected" : ""}>
        ${echapperHtml(client.nom)}${client.ville ? " — " + echapperHtml(client.ville) : ""}
      </option>`)
    .join("");
}

function remplirFiltreCategories() {
  const select = document.getElementById("filtre-categorie");
  if (!select) return;
  const categories = [...new Set(
    donneesClient.produits
      .map(produit => String(produit.categorie || "").trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "fr"));

  select.innerHTML = '<option value="">Toutes les catégories</option>' +
    categories.map(categorie => `<option value="${echapperHtml(categorie)}">${echapperHtml(categorie)}</option>`).join("");
}

/* ---------- Panier ---------- */
function lirePaniers() {
  try {
    const brut = JSON.parse(localStorage.getItem(PANIERS_KEY) || "{}");
    return brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  } catch (erreur) {
    return {};
  }
}

function sauverPanier() {
  const paniers = lirePaniers();
  paniers[idClient] = panier;
  localStorage.setItem(PANIERS_KEY, JSON.stringify(paniers));
}

function chargerPanier() {
  const paniers = lirePaniers();
  const lignes = Array.isArray(paniers[idClient]) ? paniers[idClient] : [];
  panier = lignes
    .map(ligne => {
      const produit = produitParId(ligne.produitId);
      if (!produit) return null;
      return {
        produitId: produit.id,
        quantite: borner(Math.round(Number(ligne.quantite) || 1), 1, stockProduit(produit))
      };
    })
    .filter(Boolean);
}

function lignesPanier() {
  return panier
    .map(ligne => {
      const produit = produitParId(ligne.produitId);
      if (!produit) return null;
      const prixUnitaire = Number(produit.prix) || 0;
      return {
        produitId: produit.id,
        produit,
        quantite: ligne.quantite,
        prixUnitaire,
        total: arrondi(prixUnitaire * ligne.quantite)
      };
    })
    .filter(Boolean);
}

function totauxPanier() {
  const lignes = lignesPanier().map(ligne => ({
    prixUnitaire: ligne.prixUnitaire,
    quantite: ligne.quantite
  }));
  return calculerTotaux(lignes, TVA_DEFAUT);
}

function ajouterAuPanier(produit, quantite) {
  const stock = stockProduit(produit);
  if (stock <= 0) {
    afficherToast("Ce produit est indisponible.", "error");
    return;
  }

  const quantiteVoulue = borner(Math.round(Number(quantite) || 1), 1, stock);
  const ligne = panier.find(element => element.produitId === produit.id);
  if (ligne) {
    ligne.quantite = borner(ligne.quantite + quantiteVoulue, 1, stock);
  } else {
    panier.push({ produitId: produit.id, quantite: quantiteVoulue });
  }

  sauverPanier();
  rendreProduits();
  rendrePanier();
  mettreAJourCompteurs();
  afficherToast(`${quantiteVoulue} × ${produit.nom} ajouté à votre sélection.`);
}

function retirerDuPanier(produitId) {
  panier = panier.filter(ligne => ligne.produitId !== produitId);
  sauverPanier();
  rendreProduits();
  rendrePanier();
  mettreAJourCompteurs();
}

function modifierQuantite(produitId, quantite) {
  const produit = produitParId(produitId);
  if (!produit) return;
  const ligne = panier.find(element => element.produitId === produitId);
  if (!ligne) return;
  ligne.quantite = borner(Math.round(Number(quantite) || 1), 1, stockProduit(produit));
  sauverPanier();
  rendreProduits();
  rendrePanier();
  mettreAJourCompteurs();
}

/* ---------- Affichage : produits ---------- */
function rendreProduits() {
  const grille = document.getElementById("produits-grid");
  if (!grille) return;

  const terme = normaliser(rechercheProduits);
  const liste = donneesClient.produits
    .filter(produit => !categorieChoisie || produit.categorie === categorieChoisie)
    .filter(produit => !terme || normaliser(`${produit.nom} ${produit.reference} ${produit.categorie}`).includes(terme))
    .sort((a, b) => String(a.nom).localeCompare(String(b.nom), "fr"));

  if (!liste.length) {
    grille.innerHTML = `
      <div class="client-vide" style="grid-column: 1 / -1;">
        <div class="empty-icon">${icone("search", 22)}</div>
        <strong>Aucun produit trouvé</strong>
        <p>Essayez un autre mot-clé ou une autre catégorie.</p>
      </div>`;
    return;
  }

  grille.innerHTML = liste.map(produit => {
    const stock = stockProduit(produit);
    const dansPanier = panier.find(ligne => ligne.produitId === produit.id);
    return `
      <article class="produit-carte" data-produit="${produit.id}">
        <div class="produit-top">
          <span class="produit-cat">${echapperHtml(produit.categorie || "Produit")}</span>
          ${badgeStock(produit)}
        </div>
        <h3>${echapperHtml(produit.nom)}</h3>
        <p class="produit-ref">Réf. ${echapperHtml(produit.reference || "—")}</p>
        <div class="produit-prix">${formatMontant(produit.prix)} <span>HT</span></div>
        ${dansPanier ? `<p class="produit-dans">Déjà ${dansPanier.quantite} dans ma sélection</p>` : ""}
        <div class="produit-actions">
          <div class="qte-control">
            <button type="button" data-qte="-1" aria-label="Diminuer la quantité" ${stock <= 0 ? "disabled" : ""}>−</button>
            <input type="number" min="1" max="${stock}" value="1" aria-label="Quantité souhaitée" ${stock <= 0 ? "disabled" : ""}>
            <button type="button" data-qte="1" aria-label="Augmenter la quantité" ${stock <= 0 ? "disabled" : ""}>+</button>
          </div>
          <span class="produit-stock">${stock} en stock</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-ajouter ${stock <= 0 ? "disabled" : ""}>
          ${stock <= 0 ? "Indisponible" : "Ajouter à ma sélection"}
        </button>
      </article>`;
  }).join("");
}

/* ---------- Affichage : panier ---------- */
function rendrePanier() {
  const zone = document.getElementById("panier-contenu");
  if (!zone) return;

  const lignes = lignesPanier();

  if (!lignes.length) {
    zone.innerHTML = `
      <div class="client-vide">
        <div class="empty-icon">${icone("cart", 22)}</div>
        <strong>Votre sélection est vide</strong>
        <p>Ajoutez des produits depuis l'onglet « Produits ».</p>
        <button type="button" class="btn btn-primary btn-sm" data-voir-produits>Voir les produits</button>
      </div>`;
  } else {
    zone.innerHTML = `
      <div class="table-wrap">
        <table class="table panier-table">
          <thead>
            <tr>
              <th>Produit</th>
              <th class="num">Prix unitaire</th>
              <th>Quantité</th>
              <th class="num">Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${lignes.map(ligne => `
              <tr>
                <td>
                  <div class="panier-produit">
                    <strong>${echapperHtml(ligne.produit.nom)}</strong>
                    <span>Réf. ${echapperHtml(ligne.produit.reference || "—")}</span>
                  </div>
                </td>
                <td class="num">${formatMontant(ligne.prixUnitaire)}</td>
                <td>
                  <div class="qte-control">
                    <button type="button" data-panier-moins="${ligne.produitId}" aria-label="Diminuer">−</button>
                    <input type="number" min="1" max="${stockProduit(ligne.produit)}" value="${ligne.quantite}" data-panier-input="${ligne.produitId}" aria-label="Quantité">
                    <button type="button" data-panier-plus="${ligne.produitId}" aria-label="Augmenter">+</button>
                  </div>
                </td>
                <td class="num panier-total-cell">${formatMontant(ligne.total)}</td>
                <td class="td-actions">
                  <button type="button" class="icon-btn danger small" data-retirer="${ligne.produitId}" aria-label="Retirer ${echapperHtml(ligne.produit.nom)}">${icone("trash", 15)}</button>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  const totaux = totauxPanier();
  const unites = lignes.reduce((total, ligne) => total + ligne.quantite, 0);
  const articles = document.getElementById("resume-articles");
  const sousTotal = document.getElementById("resume-sous-total");
  const tva = document.getElementById("resume-tva");
  const total = document.getElementById("resume-total");
  const bouton = document.getElementById("btn-demande");

  if (articles) articles.textContent = `${unites} article${unites > 1 ? "s" : ""}`;
  if (sousTotal) sousTotal.textContent = formatMontant(totaux.sousTotal);
  if (tva) tva.textContent = formatMontant(totaux.tva);
  if (total) total.textContent = formatMontant(totaux.total);
  if (bouton) bouton.disabled = !lignes.length || !idClient;
}

/* ---------- Affichage : demandes ---------- */
function rendreDemandes() {
  const zone = document.getElementById("demandes-body");
  if (!zone) return;

  const demandes = lireDemandes()
    .filter(demande => demande.clientId === idClient)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  if (!demandes.length) {
    zone.innerHTML = `
      <div class="client-vide">
        <div class="empty-icon">${icone("file", 22)}</div>
        <strong>Aucune demande enregistrée</strong>
        <p>Vos sélections enregistrées apparaîtront ici.</p>
      </div>`;
    return;
  }

  zone.innerHTML = demandes.map(demande => {
    const lignes = Array.isArray(demande.lignes) ? demande.lignes : [];
    const unites = lignes.reduce((total, ligne) => total + (Number(ligne.quantite) || 0), 0);
    return `
      <div class="demande-item">
        <div>
          <strong>${formatDateHeure(demande.date)}</strong>
          <span>${lignes.length} article${lignes.length > 1 ? "s" : ""} — ${unites} unité${unites > 1 ? "s" : ""}</span>
        </div>
        <div class="demande-droite">
          <strong>${formatMontant(demande.total)}</strong>
          <span class="badge badge-warning">En attente</span>
        </div>
      </div>`;
  }).join("");
}

/* ---------- Affichage : factures ---------- */
function rendreFactures() {
  const statistiques = document.getElementById("client-stats");
  if (!statistiques) return;

  const factures = facturesDuClient();
  const payees = factures.filter(facture => facture.statut === "payee");
  const nonPayees = factures.filter(facture => facture.statut !== "payee");

  statistiques.innerHTML = `
    <div class="stat-client accent"><span>Total facturé</span><strong>${formatMontant(sommeTotaux(factures))}</strong></div>
    <div class="stat-client"><span>Déjà payé</span><strong>${formatMontant(sommeTotaux(payees))}</strong></div>
    <div class="stat-client orange"><span>Reste à payer</span><strong>${formatMontant(sommeTotaux(nonPayees))}</strong></div>
    <div class="stat-client"><span>Factures</span><strong>${factures.length}</strong></div>`;

  let liste = factures;
  if (filtreFactures === "payees") liste = payees;
  else if (filtreFactures === "a_payer") liste = nonPayees;

  const terme = normaliser(rechercheFactures);
  if (terme) {
    liste = liste.filter(facture => normaliser(`${facture.numero} ${facture.total}`).includes(terme));
  }

  const corps = document.getElementById("factures-client-body");
  if (!corps) return;

  if (!liste.length) {
    corps.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="client-vide">
            <div class="empty-icon">${icone("factures", 22)}</div>
            <strong>Aucune facture</strong>
            <p>${factures.length ? "Aucune facture ne correspond à ce filtre." : "Aucune facture n'est associée à ce compte pour le moment."}</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  corps.innerHTML = liste.map(facture => `
    <tr>
      <td><strong>${echapperHtml(facture.numero)}</strong></td>
      <td>${formatDate(facture.date)}</td>
      <td>${formatDate(facture.echeance)}</td>
      <td class="num cell-num">${formatMontant(facture.total)}</td>
      <td>
        ${badgeStatut(facture.statut)}
        ${factureEnRetard(facture) ? '<span class="badge badge-danger">En retard</span>' : ""}
      </td>
      <td class="td-actions">
        <a class="btn btn-light btn-sm" href="facture-detail.html?id=${encodeURIComponent(facture.id)}&profil=client">Détails</a>
      </td>
    </tr>`).join("");
}

/* ---------- Compteurs et rendu global ---------- */
function mettreAJourCompteurs() {
  const compteurPanier = document.getElementById("panier-count");
  const compteurFactures = document.getElementById("fact-count");
  if (compteurPanier) compteurPanier.textContent = panier.length;
  if (compteurFactures) compteurFactures.textContent = facturesDuClient().length;
}

function rendreTout() {
  const client = clientCourant();
  const nom = document.getElementById("client-nom");
  if (nom) nom.textContent = client ? client.nom : "Client";

  rendreProduits();
  rendrePanier();
  rendreDemandes();
  rendreFactures();
  mettreAJourCompteurs();
}

/* ---------- Navigation par onglets ---------- */
function changerOnglet(nom, defiler = true) {
  ongletActif = nom;

  document.querySelectorAll(".client-tab").forEach(bouton => {
    const actif = bouton.dataset.onglet === nom;
    bouton.classList.toggle("active", actif);
    bouton.setAttribute("aria-selected", actif ? "true" : "false");
  });

  document.querySelectorAll(".client-panel").forEach(panneau => {
    panneau.classList.toggle("hidden", panneau.id !== `panel-${nom}`);
  });

  try {
    history.replaceState(null, "", "#" + nom);
  } catch (erreur) {
    /* navigation locale sans historique : sans conséquence */
  }

  if (nom === "produits") rendreProduits();
  if (nom === "selection") {
    rendrePanier();
    rendreDemandes();
  }
  if (nom === "factures") rendreFactures();

  if (defiler) window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Enregistrement d'une demande ---------- */
function enregistrerDemande() {
  const client = clientCourant();
  if (!client) {
    afficherToast("Aucun compte client n'est disponible.", "error");
    return;
  }

  const lignes = lignesPanier();
  if (!lignes.length) {
    afficherToast("Votre sélection est vide.", "error");
    return;
  }

  const totaux = totauxPanier();
  const demandes = lireDemandes();
  demandes.push({
    id: uid("dem"),
    clientId: client.id,
    clientNom: client.nom,
    date: new Date().toISOString(),
    lignes: lignes.map(ligne => ({
      produitId: ligne.produitId,
      designation: ligne.produit.nom,
      prixUnitaire: ligne.prixUnitaire,
      quantite: ligne.quantite,
      total: ligne.total
    })),
    tvaTaux: TVA_DEFAUT,
    sousTotal: totaux.sousTotal,
    tva: totaux.tva,
    total: totaux.total,
    statut: "en_attente"
  });
  enregistrerDemandes(demandes);

  panier = [];
  sauverPanier();
  rendreProduits();
  rendrePanier();
  rendreDemandes();
  mettreAJourCompteurs();
  afficherToast("Votre demande a bien été enregistrée.");
  changerOnglet("selection");
}

/* ---------- Événements ---------- */
function brancherEvenements() {
  const choixClient = document.getElementById("choix-client");
  if (choixClient) {
    choixClient.addEventListener("change", function () {
      idClient = choixClient.value;
      definirClientActif(idClient);
      chargerPanier();
      rendreTout();
      afficherToast("Compte client sélectionné.");
    });
  }

  document.querySelectorAll(".client-tab").forEach(bouton => {
    bouton.addEventListener("click", () => changerOnglet(bouton.dataset.onglet));
  });

  const recherche = document.getElementById("recherche-produits");
  if (recherche) {
    recherche.addEventListener("input", function () {
      rechercheProduits = recherche.value;
      rendreProduits();
    });
  }

  const categorie = document.getElementById("filtre-categorie");
  if (categorie) {
    categorie.addEventListener("change", function () {
      categorieChoisie = categorie.value;
      rendreProduits();
    });
  }

  const grille = document.getElementById("produits-grid");
  if (grille) {
    grille.addEventListener("click", function (evenement) {
      const carte = evenement.target.closest("[data-produit]");
      if (!carte) return;
      const produit = produitParId(carte.dataset.produit);
      if (!produit) return;
      const champ = carte.querySelector("input[type='number']");

      const boutonQuantite = evenement.target.closest("[data-qte]");
      if (boutonQuantite && champ) {
        const maximum = stockProduit(produit);
        champ.value = borner(
          (Number(champ.value) || 1) + Number(boutonQuantite.dataset.qte),
          1,
          maximum
        );
        return;
      }

      if (evenement.target.closest("[data-ajouter]")) {
        ajouterAuPanier(produit, champ ? champ.value : 1);
      }
    });

    grille.addEventListener("change", function (evenement) {
      if (!evenement.target.matches("input[type='number']")) return;
      const carte = evenement.target.closest("[data-produit]");
      const produit = carte ? produitParId(carte.dataset.produit) : null;
      if (!produit) return;
      evenement.target.value = borner(
        Math.round(Number(evenement.target.value) || 1),
        1,
        stockProduit(produit)
      );
    });
  }

  const panneauSelection = document.getElementById("panel-selection");
  if (panneauSelection) {
    panneauSelection.addEventListener("click", function (evenement) {
      if (evenement.target.closest("[data-voir-produits]")) {
        changerOnglet("produits");
        return;
      }

      const retirer = evenement.target.closest("[data-retirer]");
      if (retirer) {
        retirerDuPanier(retirer.dataset.retirer);
        return;
      }

      const moins = evenement.target.closest("[data-panier-moins]");
      if (moins) {
        const ligne = panier.find(element => element.produitId === moins.dataset.panierMoins);
        if (ligne) modifierQuantite(ligne.produitId, ligne.quantite - 1);
        return;
      }

      const plus = evenement.target.closest("[data-panier-plus]");
      if (plus) {
        const ligne = panier.find(element => element.produitId === plus.dataset.panierPlus);
        if (ligne) modifierQuantite(ligne.produitId, ligne.quantite + 1);
        return;
      }
    });

    panneauSelection.addEventListener("change", function (evenement) {
      const champ = evenement.target.closest("[data-panier-input]");
      if (!champ) return;
      modifierQuantite(champ.dataset.panierInput, champ.value);
    });
  }

  const vider = document.getElementById("vider-panier");
  if (vider) {
    vider.addEventListener("click", async function () {
      if (!panier.length) {
        afficherToast("Votre sélection est déjà vide.", "info");
        return;
      }
      const confirmation = await confirmer(
        "Voulez-vous retirer tous les articles de votre sélection ?",
        "Vider ma sélection",
        "Vider"
      );
      if (!confirmation) return;
      panier = [];
      sauverPanier();
      rendreProduits();
      rendrePanier();
      mettreAJourCompteurs();
      afficherToast("Sélection vidée.");
    });
  }

  const boutonDemande = document.getElementById("btn-demande");
  if (boutonDemande) {
    boutonDemande.addEventListener("click", enregistrerDemande);
  }

  const filtres = document.getElementById("filtre-factures");
  if (filtres) {
    filtres.addEventListener("click", function (evenement) {
      const bouton = evenement.target.closest("[data-filtre]");
      if (!bouton) return;
      filtreFactures = bouton.dataset.filtre;
      filtres.querySelectorAll("[data-filtre]").forEach(element => {
        element.classList.toggle("active", element === bouton);
      });
      rendreFactures();
    });
  }

  const rechercheFacture = document.getElementById("recherche-factures");
  if (rechercheFacture) {
    rechercheFacture.addEventListener("input", function () {
      rechercheFactures = rechercheFacture.value;
      rendreFactures();
    });
  }
}
