/* =========================================================
   FacturePro - Détail, paiement, impression, suppression
   ========================================================= */

let donneesDetail = null;
let factureDetail = null;

document.addEventListener("DOMContentLoaded", initialiserDetail);

function initialiserDetail() {
  donneesDetail = getDonnees();

  const parametres = new URLSearchParams(window.location.search);
  const id = parametres.get("id");
  const modeClient = parametres.get("profil") === "client";
  const lienRetour = modeClient ? "client.html#factures" : "factures.html";
  const texteRetour = modeClient ? "← Mon espace" : "← Factures";

  if (modeClient) {
    document.body.classList.add("mode-client");
    const titrePage = document.querySelector(".topbar-title h1");
    if (titrePage) titrePage.textContent = "Détail de ma facture";
  }
  const lienTopbar = document.querySelector(".topbar-right a.btn-light");
  if (lienTopbar) {
    lienTopbar.setAttribute("href", lienRetour);
    lienTopbar.textContent = texteRetour;
  }

  factureDetail = donneesDetail.factures.find(f => f.id === id) || null;

  const conteneur = document.getElementById("document-container");

  if (!factureDetail) {
    document.getElementById("detail-subtitle").textContent = "Facture introuvable";
    document.getElementById("detail-actions").classList.add("hidden");
    document.querySelectorAll(".js-imprimer").forEach(bouton => bouton.classList.add("hidden"));
    conteneur.innerHTML = `
      <div class="card not-found">
        <div class="empty-icon">${icone("factures", 24)}</div>
        <h2>Facture introuvable</h2>
        <p>Cette facture n'existe pas ou a été supprimée.</p>
        <a href="${lienRetour}" class="btn btn-primary">${modeClient ? "Retour à mes factures" : "Retour aux factures"}</a>
      </div>`;
    return;
  }

  document.title = `${factureDetail.numero} - FacturePro`;
  document.getElementById("detail-subtitle").textContent = `${factureDetail.numero} — ${factureDetail.clientNom}`;

  document.querySelectorAll(".js-imprimer").forEach(bouton => {
    bouton.addEventListener("click", () => window.print());
  });

  if (modeClient) {
    document.getElementById("btn-paiement").classList.add("hidden");
    document.getElementById("btn-modifier").classList.add("hidden");
    document.getElementById("btn-supprimer").classList.add("hidden");
    const lienDetail = document.querySelector("#detail-actions .btn-lien");
    if (lienDetail) {
      lienDetail.setAttribute("href", lienRetour);
      lienDetail.textContent = "← Retour à mes factures";
    }
    const actions = document.querySelector("#detail-actions .detail-actions");
    if (actions) {
      actions.insertAdjacentHTML("afterbegin", '<span class="badge badge-info">Consultation seule</span>');
    }
  } else {
    document.getElementById("btn-modifier").href = `facture-form.html?id=${encodeURIComponent(factureDetail.id)}`;
    document.getElementById("btn-paiement").addEventListener("click", basculerPaiement);
    document.getElementById("btn-supprimer").addEventListener("click", supprimerFacture);
  }

  afficherFacture();

  if (!modeClient && parametres.get("enregistree") === "1") {
    afficherToast("Facture enregistrée avec succès.");
  }
  if (parametres.get("imprimer") === "1") {
    setTimeout(() => window.print(), 500);
  }
}

function coordonneesClient(client) {
  return [client.adresse, client.ville, client.email, client.telephone]
    .filter(valeur => valeur && String(valeur).trim())
    .map(valeur => echapperHtml(valeur))
    .join("<br>") || "—";
}

function afficherFacture() {
  const conteneur = document.getElementById("document-container");
  const client = factureDetail.clientInfo || donneesDetail.clients.find(c => c.id === factureDetail.clientId) || {
    nom: factureDetail.clientNom || "Client supprimé"
  };
  const lignes = factureDetail.lignes || [];
  const payee = factureDetail.statut === "payee";
  const totaux = (factureDetail.sousTotal === undefined)
    ? calculerTotaux(lignes, factureDetail.tvaTaux)
    : {
        sousTotal: factureDetail.sousTotal,
        tva: factureDetail.tva,
        total: factureDetail.total
      };

  conteneur.innerHTML = `
    <article class="facture-document" id="facture-document">
      <div class="doc-head">
        <div class="doc-brand">
          <span class="brand-mark">F</span>
          <div>
            <strong>FacturePro</strong>
            <span>Gestion de facturation</span>
          </div>
        </div>
        <div class="doc-title">
          <h2>FACTURE</h2>
          <p>N° ${echapperHtml(factureDetail.numero)}</p>
          <span class="badge ${payee ? "badge-success" : "badge-warning"} doc-status">${payee ? "Payée" : "Non payée"}</span>
        </div>
      </div>

      <div class="doc-parties">
        <div>
          <h4>Émetteur</h4>
          <strong>${echapperHtml(ENTREPRISE.nom)}</strong>
          <p>${echapperHtml(ENTREPRISE.adresse)}<br>${echapperHtml(ENTREPRISE.ville)}<br>${echapperHtml(ENTREPRISE.email)}<br>${echapperHtml(ENTREPRISE.telephone)}</p>
          <p class="doc-mf">${echapperHtml(ENTREPRISE.matricule)}</p>
        </div>
        <div>
          <h4>Facturé à</h4>
          <strong>${echapperHtml(client.nom || factureDetail.clientNom || "Client supprimé")}</strong>
          <p>${coordonneesClient(client)}</p>
        </div>
      </div>

      <div class="doc-meta">
        <div><span>Date de facture</span><strong>${formatDate(factureDetail.date)}</strong></div>
        <div><span>Échéance</span><strong>${formatDate(factureDetail.echeance)}</strong></div>
        <div><span>Nombre d'articles</span><strong>${lignes.length}</strong></div>
        <div><span>Paiement</span><strong>${payee
          ? (factureDetail.datePaiement ? "Payée le " + formatDate(factureDetail.datePaiement) : "Payée")
          : "En attente"}</strong></div>
      </div>

      <table class="doc-table">
        <thead>
          <tr>
            <th>Désignation</th>
            <th class="num">Prix unitaire</th>
            <th class="num">Qté</th>
            <th class="num">Total HT</th>
          </tr>
        </thead>
        <tbody>
          ${lignes.map(ligne => `
            <tr>
              <td>${echapperHtml(ligne.designation)}</td>
              <td class="num">${formatMontant(ligne.prixUnitaire)}</td>
              <td class="num">${ligne.quantite}</td>
              <td class="num">${formatMontant(ligne.total)}</td>
            </tr>`).join("")}
        </tbody>
      </table>

      <div class="doc-bottom">
        <div class="doc-notes">
          <h4>Notes</h4>
          <p>${factureDetail.notes
            ? echapperHtml(factureDetail.notes).replace(/\n/g, "<br>")
            : "Merci de votre confiance."}</p>
          <div class="doc-paiement">
            <strong>Informations de paiement</strong>
            <p>Paiement par virement, chèque ou espèces. Merci de rappeler le numéro de facture lors du règlement.</p>
          </div>
        </div>
        <div class="doc-totals">
          <div><span>Sous-total HT</span><span>${formatMontant(totaux.sousTotal)}</span></div>
          <div><span>TVA (${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(factureDetail.tvaTaux) || 0)} %)</span><span>${formatMontant(totaux.tva)}</span></div>
          <div class="grand"><span>Total TTC</span><span>${formatMontant(totaux.total)}</span></div>
        </div>
      </div>

      <div class="doc-footer">
        <span>${echapperHtml(ENTREPRISE.nom)} — ${echapperHtml(ENTREPRISE.adresse)}, ${echapperHtml(ENTREPRISE.ville)}</span>
        <span>Merci de votre confiance.</span>
      </div>
    </article>`;

  const boutonPaiement = document.getElementById("btn-paiement");
  boutonPaiement.innerHTML = payee
    ? `${icone("undo", 17)} Marquer non payée`
    : `${icone("check", 17)} Marquer payée`;
  boutonPaiement.classList.toggle("btn-primary", !payee);
  boutonPaiement.classList.toggle("btn-light", payee);
}

function basculerPaiement() {
  const devientPayee = factureDetail.statut !== "payee";
  factureDetail.statut = devientPayee ? "payee" : "non_payee";
  factureDetail.datePaiement = devientPayee ? dateISO() : "";
  enregistrerDonnees(donneesDetail);
  afficherFacture();
  afficherToast(devientPayee
    ? `La facture ${factureDetail.numero} est maintenant payée.`
    : `La facture ${factureDetail.numero} est de nouveau non payée.`);
}

async function supprimerFacture() {
  const confirmation = await confirmer(
    `Supprimer la facture ${factureDetail.numero} ? Le stock de ses articles sera automatiquement restitué.`,
    "Supprimer cette facture",
    "Supprimer"
  );
  if (!confirmation) return;

  restaurerStockFacture(donneesDetail, factureDetail.id);
  donneesDetail.factures = donneesDetail.factures.filter(f => f.id !== factureDetail.id);
  enregistrerDonnees(donneesDetail);
  window.location.href = "factures.html?supprime=1";
}
