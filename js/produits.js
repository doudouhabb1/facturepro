/* =========================================================
   FacturePro - Gestion des produits
   Ajouter, modifier, supprimer, rechercher, afficher
   ========================================================= */

let donneesProduits = null;
let dialogueProduit = null;

document.addEventListener("DOMContentLoaded", initialiserProduits);

function initialiserProduits() {
  donneesProduits = getDonnees();
  dialogueProduit = document.getElementById("produit-dialog");

  document.getElementById("btn-nouveau-produit").addEventListener("click", () => ouvrirFormulaireProduit());
  document.getElementById("produit-form").addEventListener("submit", enregistrerProduit);
  document.getElementById("recherche-produits").addEventListener("input", afficherProduits);
  document.getElementById("produits-body").addEventListener("click", gererActionsProduit);

  afficherProduits();
}

function afficherProduits() {
  const recherche = document.getElementById("recherche-produits").value.trim().toLowerCase();
  const corps = document.getElementById("produits-body");
  const compteur = document.getElementById("produits-count");

  const liste = [...donneesProduits.produits]
    .filter(produit => {
      const texte = [produit.nom, produit.reference, produit.categorie]
        .join(" ").toLowerCase();
      return texte.includes(recherche);
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  compteur.textContent = `${liste.length} produit${liste.length > 1 ? "s" : ""}`;

  if (!liste.length) {
    corps.innerHTML = `
      <tr><td colspan="6">
        <div class="empty-state">
          <div class="empty-icon">${icone("produits", 24)}</div>
          <strong>${recherche ? "Aucun résultat" : "Aucun produit enregistré"}</strong>
          <p>${recherche ? "Essayez un autre mot-clé." : "Cliquez sur « Nouveau produit » pour commencer."}</p>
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
            <span>${echapperHtml(produit.categorie || "Sans catégorie")}</span>
          </div>
        </div>
      </td>
      <td><span class="mono">${echapperHtml(produit.reference || "—")}</span></td>
      <td>${echapperHtml(produit.categorie || "—")}</td>
      <td class="cell-num">${formatMontant(produit.prix)}</td>
      <td>
        <strong>${produit.stock}</strong>
        ${badgeStock(produit)}
        <span class="cell-sub">Seuil : ${produit.stockMin}</span>
      </td>
      <td class="td-actions">
        <div class="table-actions">
          <a class="icon-btn small" href="stock.html" title="Gérer le stock">${icone("stock", 16)}</a>
          <button type="button" class="icon-btn small" data-action="modifier" data-id="${produit.id}" title="Modifier">${icone("edit", 16)}</button>
          <button type="button" class="icon-btn small danger" data-action="supprimer" data-id="${produit.id}" title="Supprimer">${icone("trash", 16)}</button>
        </div>
      </td>
    </tr>`).join("");
}

function ouvrirFormulaireProduit(produit = null) {
  const formulaire = document.getElementById("produit-form");
  formulaire.reset();

  const champStock = document.getElementById("produit-stock");
  const libelleStock = document.getElementById("produit-stock-label");
  const aideStock = document.getElementById("produit-stock-hint");

  document.getElementById("produit-id").value = produit ? produit.id : "";
  document.getElementById("produit-dialog-title").textContent = produit ? "Modifier le produit" : "Nouveau produit";
  document.getElementById("produit-dialog-subtitle").textContent = produit
    ? "Modifiez les informations du produit."
    : "Ajoutez un produit à votre catalogue.";

  if (produit) {
    document.getElementById("produit-nom").value = produit.nom || "";
    document.getElementById("produit-reference").value = produit.reference || "";
    document.getElementById("produit-categorie").value = produit.categorie || "";
    document.getElementById("produit-prix").value = produit.prix;
    document.getElementById("produit-stock").value = produit.stock;
    document.getElementById("produit-stock-min").value = produit.stockMin;
    champStock.disabled = true;
    libelleStock.textContent = "Stock actuel";
    aideStock.textContent = "Le stock se modifie depuis la page Stock.";
  } else {
    champStock.disabled = false;
    champStock.value = 0;
    document.getElementById("produit-stock-min").value = 5;
    libelleStock.textContent = "Stock initial";
    aideStock.textContent = "Quantité disponible au départ.";
  }

  dialogueProduit.showModal();
  setTimeout(() => document.getElementById("produit-nom").focus(), 60);
}

function enregistrerProduit(evenement) {
  evenement.preventDefault();

  const id = document.getElementById("produit-id").value;
  const nom = document.getElementById("produit-nom").value.trim();
  const referenceSaisie = document.getElementById("produit-reference").value.trim();
  const categorie = document.getElementById("produit-categorie").value.trim();
  const prix = Number(document.getElementById("produit-prix").value);
  const stock = Number(document.getElementById("produit-stock").value);
  const stockMin = Number(document.getElementById("produit-stock-min").value);

  if (!nom) {
    afficherToast("Le nom du produit est obligatoire.", "error");
    return;
  }
  if (!Number.isFinite(prix) || prix < 0) {
    afficherToast("Le prix doit être un nombre positif.", "error");
    return;
  }
  if (!Number.isInteger(stock) || stock < 0) {
    afficherToast("Le stock doit être un nombre entier positif.", "error");
    return;
  }
  if (!Number.isInteger(stockMin) || stockMin < 0) {
    afficherToast("Le seuil d'alerte doit être un nombre entier positif.", "error");
    return;
  }

  let reference = referenceSaisie.toUpperCase();
  if (!reference) {
    reference = "REF-" + String(donneesProduits.produits.length + 1).padStart(3, "0");
    while (donneesProduits.produits.some(p => p.reference.toLowerCase() === reference.toLowerCase())) {
      reference = "REF-" + String(Math.floor(Math.random() * 900) + 100);
    }
  }
  const doublon = donneesProduits.produits.some(
    produit => produit.reference.toLowerCase() === reference.toLowerCase() && produit.id !== id
  );
  if (doublon) {
    afficherToast("Cette référence est déjà utilisée par un autre produit.", "error");
    return;
  }

  const ancienProduit = donneesProduits.produits.find(produit => produit.id === id);

  if (id) {
    const index = donneesProduits.produits.findIndex(p => p.id === id);
    donneesProduits.produits[index] = {
      ...ancienProduit,
      nom, reference, categorie,
      prix: arrondi(prix),
      stockMin
    };
    enregistrerDonnees(donneesProduits);
    afficherToast("Produit mis à jour avec succès.");
  } else {
    const nouveauProduit = {
      id: uid("prod"),
      nom, reference, categorie,
      prix: arrondi(prix),
      stock: 0,
      stockMin,
      dateCreation: new Date().toISOString()
    };
    donneesProduits.produits.push(nouveauProduit);
    if (stock > 0) {
      enregistrerMouvement(donneesProduits, {
        produitId: nouveauProduit.id,
        type: "entree",
        quantite: stock,
        note: "Stock initial"
      });
    }
    enregistrerDonnees(donneesProduits);
    afficherToast("Nouveau produit ajouté.");
  }

  dialogueProduit.close();
  afficherProduits();
}

async function gererActionsProduit(evenement) {
  const bouton = evenement.target.closest("button[data-action]");
  if (!bouton) return;

  const produit = donneesProduits.produits.find(p => p.id === bouton.dataset.id);
  if (!produit) return;

  if (bouton.dataset.action === "modifier") {
    ouvrirFormulaireProduit(produit);
    return;
  }

  if (bouton.dataset.action === "supprimer") {
    const confirmation = await confirmer(
      `Supprimer le produit « ${produit.nom} » ? Les factures existantes conserveront son nom et son prix.`,
      "Supprimer ce produit",
      "Supprimer"
    );
    if (!confirmation) return;

    donneesProduits.produits = donneesProduits.produits.filter(p => p.id !== produit.id);
    enregistrerDonnees(donneesProduits);
    afficherProduits();
    afficherToast("Produit supprimé du catalogue.");
  }
}
