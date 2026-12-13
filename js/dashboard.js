/* =========================================================
   FacturePro - Tableau de bord
   ========================================================= */

document.addEventListener("DOMContentLoaded", initialiserTableauBord);

function formatMontantCourt(nombre) {
  if (nombre >= 1000) {
    return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(nombre / 1000) + " k";
  }
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(nombre);
}

function initialiserTableauBord() {
  const donnees = getDonnees();
  const factures = [...donnees.factures].sort((a, b) => {
    const dateA = (a.date || "") + (a.dateCreation || "");
    const dateB = (b.date || "") + (b.dateCreation || "");
    return dateB.localeCompare(dateA);
  });

  const payees = factures.filter(f => f.statut === "payee");
  const nonPayees = factures.filter(f => f.statut === "non_payee");
  const totalCA = arrondi(factures.reduce((total, f) => total + (Number(f.total) || 0), 0));
  const totalPaye = arrondi(payees.reduce((total, f) => total + (Number(f.total) || 0), 0));
  const totalImpaye = arrondi(nonPayees.reduce((total, f) => total + (Number(f.total) || 0), 0));

  afficherStatistiques(donnees, factures, payees, nonPayees, totalCA, totalPaye, totalImpaye);
  afficherGraphique(factures);
  afficherPaiements(payees, nonPayees, totalPaye, totalImpaye, totalCA);
  afficherDernieresFactures(factures);
  afficherAlertesStock(donnees.produits);

  const boutonReset = document.getElementById("btn-reset");
  boutonReset.addEventListener("click", async () => {
    const confirmation = await confirmer(
      "Toutes les données enregistrées (clients, produits, factures) seront remplacées par les données de démonstration. Continuer ?",
      "Réinitialiser les données",
      "Réinitialiser"
    );
    if (confirmation) reinitialiserDonnees();
  });
}

function afficherStatistiques(donnees, factures, payees, nonPayees, totalCA, totalPaye, totalImpaye) {
  const cartes = [
    {
      label: "Clients", valeur: donnees.clients.length,
      detail: "clients enregistrés", icone: "clients", lien: "clients.html"
    },
    {
      label: "Produits", valeur: donnees.produits.length,
      detail: "produits au catalogue", icone: "produits", lien: "produits.html"
    },
    {
      label: "Factures", valeur: factures.length,
      detail: "factures émises", icone: "factures", lien: "factures.html"
    },
    {
      label: "Chiffre d'affaires", valeur: formatMontant(totalCA),
      detail: "total facturé (TTC)", icone: "trending", lien: "factures.html", classe: "accent"
    },
    {
      label: "Factures payées", valeur: payees.length,
      detail: formatMontant(totalPaye) + " encaissés", icone: "check", lien: "factures.html?statut=payee", classe: "vert"
    },
    {
      label: "Factures non payées", valeur: nonPayees.length,
      detail: formatMontant(totalImpaye) + " en attente", icone: "clock", lien: "factures.html?statut=non_payee", classe: "orange"
    }
  ];

  document.getElementById("stats-grid").innerHTML = cartes.map(carte => `
    <a class="stat-card ${carte.classe || ""}" href="${carte.lien}">
      <div class="stat-top">
        <span class="stat-label">${carte.label}</span>
        <span class="stat-icon">${icone(carte.icone, 19)}</span>
      </div>
      <div class="stat-value">${carte.valeur}</div>
      <div class="stat-detail">${carte.detail}</div>
    </a>`).join("");
}

function afficherGraphique(factures) {
  const mois = [];
  const maintenant = new Date();

  for (let decalage = 5; decalage >= 0; decalage--) {
    const date = new Date(maintenant.getFullYear(), maintenant.getMonth() - decalage, 1);
    mois.push({
      cle: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(date),
      total: 0
    });
  }

  factures.forEach(facture => {
    const cle = String(facture.date || "").slice(0, 7);
    const moisCorrespondant = mois.find(m => m.cle === cle);
    if (moisCorrespondant) moisCorrespondant.total += Number(facture.total) || 0;
  });

  const maximum = Math.max(...mois.map(m => m.total), 1);
  const totalPeriode = arrondi(mois.reduce((total, m) => total + m.total, 0));

  document.getElementById("chart-total").textContent = formatMontant(totalPeriode);
  document.getElementById("chart-bars").innerHTML = mois.map(moisCourant => {
    const hauteur = Math.max(3, Math.round((moisCourant.total / maximum) * 100));
    return `
      <div class="chart-col" title="${moisCourant.label} : ${formatMontant(moisCourant.total)}">
        <span class="chart-value">${moisCourant.total > 0 ? formatMontantCourt(moisCourant.total) : ""}</span>
        <div class="chart-bar-track">
          <div class="chart-bar" style="height: ${hauteur}%"></div>
        </div>
        <span class="chart-label">${moisCourant.label}</span>
      </div>`;
  }).join("");
}

function afficherPaiements(payees, nonPayees, totalPaye, totalImpaye, totalCA) {
  const taux = totalCA > 0 ? Math.round((totalPaye / totalCA) * 100) : 0;

  document.getElementById("paiement-resume").innerHTML = `
    <div class="progress-head">
      <span>Taux d'encaissement</span>
      <strong>${taux} %</strong>
    </div>
    <div class="progress"><div style="width: ${taux}%"></div></div>
    <div class="paiement-lignes">
      <div class="paiement-ligne">
        <span class="dot vert"></span>
        <div><span>Factures payées (${payees.length})</span><strong>${formatMontant(totalPaye)}</strong></div>
      </div>
      <div class="paiement-ligne">
        <span class="dot orange"></span>
        <div><span>Factures non payées (${nonPayees.length})</span><strong>${formatMontant(totalImpaye)}</strong></div>
      </div>
    </div>
    <a href="factures.html?statut=non_payee" class="btn btn-light btn-block">Voir les factures en attente</a>`;
}

function afficherDernieresFactures(factures) {
  const corps = document.getElementById("recent-body");
  const dernieres = factures.slice(0, 5);

  if (!dernieres.length) {
    corps.innerHTML = `
      <tr><td colspan="6">
        <div class="empty-state">
          <div class="empty-icon">${icone("factures", 24)}</div>
          <strong>Aucune facture pour le moment</strong>
          <p>Créez votre première facture pour démarrer.</p>
        </div>
      </td></tr>`;
    return;
  }

  corps.innerHTML = dernieres.map(facture => `
    <tr>
      <td><span class="mono">${echapperHtml(facture.numero)}</span></td>
      <td>${echapperHtml(facture.clientNom)}</td>
      <td>${formatDate(facture.date)}</td>
      <td class="cell-num">${formatMontant(facture.total)}</td>
      <td>${badgeStatut(facture.statut)}</td>
      <td class="td-actions">
        <a class="icon-btn small" href="facture-detail.html?id=${encodeURIComponent(facture.id)}" title="Voir la facture">${icone("eye", 16)}</a>
      </td>
    </tr>`).join("");
}

function afficherAlertesStock(produits) {
  const conteneur = document.getElementById("alertes-stock");
  const alertes = produits
    .filter(produit => Number(produit.stock) <= Number(produit.stockMin))
    .sort((a, b) => (Number(a.stock) - Number(a.stockMin)) - (Number(b.stock) - Number(b.stockMin)))
    .slice(0, 5);

  if (!alertes.length) {
    conteneur.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${icone("check", 24)}</div>
        <strong>Tout va bien</strong>
        <p>Aucun produit n'a atteint son seuil d'alerte.</p>
      </div>`;
    return;
  }

  conteneur.innerHTML = alertes.map(produit => `
    <div class="alerte-item">
      <span class="alerte-icon">${icone("alert", 17)}</span>
      <div class="alerte-info">
        <strong>${echapperHtml(produit.nom)}</strong>
        <span>${produit.stock} en stock · seuil ${produit.stockMin}</span>
      </div>
      ${Number(produit.stock) <= 0
        ? '<span class="badge badge-danger">Rupture</span>'
        : '<span class="badge badge-warning">Stock bas</span>'}
    </div>`).join("") + `
    <a href="stock.html" class="btn btn-light btn-sm btn-block">Mettre à jour le stock</a>`;
}
