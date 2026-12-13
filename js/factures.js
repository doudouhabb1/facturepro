/* =========================================================
   FacturePro - Liste des factures
   Filtres, recherche, paiement, suppression
   ========================================================= */

let donneesFactures = null;
let filtreFactures = "toutes";

document.addEventListener("DOMContentLoaded", initialiserFactures);

function initialiserFactures() {
  donneesFactures = getDonnees();

  const parametres = new URLSearchParams(window.location.search);
  const statut = parametres.get("statut");
  if (statut === "payee" || statut === "non_payee") filtreFactures = statut;

  document.getElementById("factures-tabs").addEventListener("click", evenement => {
    const bouton = evenement.target.closest("button[data-filtre]");
    if (!bouton) return;
    filtreFactures = bouton.dataset.filtre;
    afficherFactures();
  });

  document.getElementById("recherche-factures").addEventListener("input", afficherFactures);
  document.getElementById("factures-body").addEventListener("click", gererActionsFacture);

  if (parametres.get("supprime") === "1") {
    afficherToast("Facture supprimée. Le stock des articles a été restitué.");
  }

  afficherFactures();
}

function afficherOnglets() {
  const toutes = donneesFactures.factures.length;
  const payees = donneesFactures.factures.filter(f => f.statut === "payee").length;
  const nonPayees = donneesFactures.factures.filter(f => f.statut === "non_payee").length;

  const onglets = [
    { id: "toutes", libelle: "Toutes", nombre: toutes },
    { id: "payee", libelle: "Payées", nombre: payees },
    { id: "non_payee", libelle: "Non payées", nombre: nonPayees }
  ];

  document.getElementById("factures-tabs").innerHTML = onglets.map(onglet => `
    <button type="button" class="tab ${filtreFactures === onglet.id ? "active" : ""}" data-filtre="${onglet.id}" role="tab">
      ${onglet.libelle}<span class="tab-count">${onglet.nombre}</span>
    </button>`).join("");
}

function afficherFactures() {
  afficherOnglets();

  const recherche = document.getElementById("recherche-factures").value.trim().toLowerCase();
  const corps = document.getElementById("factures-body");

  const liste = [...donneesFactures.factures]
    .filter(facture => filtreFactures === "toutes" || facture.statut === filtreFactures)
    .filter(facture => {
      const texte = [facture.numero, facture.clientNom, facture.date, facture.total]
        .join(" ").toLowerCase();
      return texte.includes(recherche);
    })
    .sort((a, b) => {
      const dateA = (a.date || "") + (a.dateCreation || "");
      const dateB = (b.date || "") + (b.dateCreation || "");
      return dateB.localeCompare(dateA);
    });

  if (!liste.length) {
    corps.innerHTML = `
      <tr><td colspan="7">
        <div class="empty-state">
          <div class="empty-icon">${icone("factures", 24)}</div>
          <strong>${recherche ? "Aucun résultat" : "Aucune facture dans cette catégorie"}</strong>
          <p>${recherche ? "Essayez un autre numéro ou nom de client." : "Créez une nouvelle facture pour commencer."}</p>
        </div>
      </td></tr>`;
    return;
  }

  corps.innerHTML = liste.map(facture => {
    const enRetard = factureEnRetard(facture);
    const payee = facture.statut === "payee";

    return `
      <tr>
        <td><a href="facture-detail.html?id=${encodeURIComponent(facture.id)}" class="mono" style="font-weight: 700; color: var(--vert-fonce);">${echapperHtml(facture.numero)}</a></td>
        <td>${echapperHtml(facture.clientNom || "Client supprimé")}</td>
        <td>${formatDate(facture.date)}</td>
        <td>
          ${enRetard
            ? `<span class="text-danger" style="font-weight: 600;">${formatDate(facture.echeance)}</span><span class="cell-sub text-danger">En retard</span>`
            : formatDate(facture.echeance)}
        </td>
        <td class="cell-num">${formatMontant(facture.total)}</td>
        <td>${badgeStatut(facture.statut)}</td>
        <td class="td-actions">
          <div class="table-actions">
            <a class="icon-btn small" href="facture-detail.html?id=${encodeURIComponent(facture.id)}" title="Voir / imprimer">${icone("eye", 16)}</a>
            <a class="icon-btn small" href="facture-form.html?id=${encodeURIComponent(facture.id)}" title="Modifier">${icone("edit", 16)}</a>
            <button type="button" class="icon-btn small" data-action="paiement" data-id="${facture.id}" title="${payee ? "Marquer comme non payée" : "Marquer comme payée"}">
              ${payee ? icone("undo", 16) : icone("check", 16)}
            </button>
            <button type="button" class="icon-btn small danger" data-action="supprimer" data-id="${facture.id}" title="Supprimer">${icone("trash", 16)}</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

async function gererActionsFacture(evenement) {
  const bouton = evenement.target.closest("button[data-action]");
  if (!bouton) return;

  const facture = donneesFactures.factures.find(f => f.id === bouton.dataset.id);
  if (!facture) return;

  if (bouton.dataset.action === "paiement") {
    const devientPayee = facture.statut !== "payee";
    facture.statut = devientPayee ? "payee" : "non_payee";
    facture.datePaiement = devientPayee ? dateISO() : "";
    enregistrerDonnees(donneesFactures);
    afficherFactures();
    afficherToast(devientPayee
      ? `La facture ${facture.numero} est marquée comme payée.`
      : `La facture ${facture.numero} est marquée comme non payée.`);
    return;
  }

  if (bouton.dataset.action === "supprimer") {
    const confirmation = await confirmer(
      `Supprimer la facture ${facture.numero} ? Le stock de ses articles sera automatiquement restitué.`,
      "Supprimer cette facture",
      "Supprimer"
    );
    if (!confirmation) return;

    restaurerStockFacture(donneesFactures, facture.id);
    donneesFactures.factures = donneesFactures.factures.filter(f => f.id !== facture.id);
    enregistrerDonnees(donneesFactures);
    afficherFactures();
    afficherToast("Facture supprimée. Le stock a été restitué.");
  }
}
