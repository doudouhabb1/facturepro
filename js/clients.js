/* =========================================================
   FacturePro - Gestion des clients
   Ajouter, modifier, supprimer, rechercher, afficher
   ========================================================= */

let donneesClients = null;
let dialogueClient = null;

document.addEventListener("DOMContentLoaded", initialiserClients);

function initialiserClients() {
  donneesClients = getDonnees();
  dialogueClient = document.getElementById("client-dialog");

  document.getElementById("btn-nouveau-client").addEventListener("click", () => ouvrirFormulaireClient());
  document.getElementById("client-form").addEventListener("submit", enregistrerClient);
  document.getElementById("recherche-clients").addEventListener("input", afficherClients);
  document.getElementById("clients-body").addEventListener("click", gererActionsClient);

  afficherClients();
}

function afficherClients() {
  const recherche = document.getElementById("recherche-clients").value.trim().toLowerCase();
  const corps = document.getElementById("clients-body");
  const compteur = document.getElementById("clients-count");

  const liste = [...donneesClients.clients]
    .filter(client => {
      const texte = [client.nom, client.contact, client.email, client.telephone, client.adresse, client.ville]
        .join(" ").toLowerCase();
      return texte.includes(recherche);
    })
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  compteur.textContent = `${liste.length} client${liste.length > 1 ? "s" : ""}`;

  if (!liste.length) {
    corps.innerHTML = `
      <tr><td colspan="7">
        <div class="empty-state">
          <div class="empty-icon">${icone("clients", 24)}</div>
          <strong>${recherche ? "Aucun résultat" : "Aucun client enregistré"}</strong>
          <p>${recherche ? "Essayez un autre mot-clé." : "Cliquez sur « Nouveau client » pour commencer."}</p>
        </div>
      </td></tr>`;
    return;
  }

  corps.innerHTML = liste.map(client => {
    const facturesClient = donneesClients.factures.filter(facture => facture.clientId === client.id);
    const totalFacture = arrondi(facturesClient.reduce((total, facture) => total + (Number(facture.total) || 0), 0));
    const nombreFactures = facturesClient.length;

    return `
      <tr>
        <td>
          <div class="cell-user">
            <span class="avatar">${echapperHtml(initiales(client.nom))}</span>
            <div>
              <strong>${echapperHtml(client.nom)}</strong>
              <span>${echapperHtml(client.email || client.adresse || "—")}</span>
            </div>
          </div>
        </td>
        <td>${echapperHtml(client.contact || "—")}</td>
        <td>${echapperHtml(client.telephone || "—")}</td>
        <td>${echapperHtml(client.ville || "—")}</td>
        <td><span class="badge badge-neutre">${nombreFactures} facture${nombreFactures > 1 ? "s" : ""}</span></td>
        <td class="cell-num">${formatMontant(totalFacture)}</td>
        <td class="td-actions">
          <div class="table-actions">
            <button type="button" class="icon-btn small" data-action="modifier" data-id="${client.id}" title="Modifier">${icone("edit", 16)}</button>
            <button type="button" class="icon-btn small danger" data-action="supprimer" data-id="${client.id}" title="Supprimer">${icone("trash", 16)}</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

function ouvrirFormulaireClient(client = null) {
  const formulaire = document.getElementById("client-form");
  formulaire.reset();

  document.getElementById("client-id").value = client ? client.id : "";
  document.getElementById("client-dialog-title").textContent = client ? "Modifier le client" : "Nouveau client";
  document.getElementById("client-dialog-subtitle").textContent = client
    ? "Modifiez les informations puis enregistrez."
    : "Renseignez les informations du client.";

  if (client) {
    document.getElementById("client-nom").value = client.nom || "";
    document.getElementById("client-contact").value = client.contact || "";
    document.getElementById("client-email").value = client.email || "";
    document.getElementById("client-telephone").value = client.telephone || "";
    document.getElementById("client-adresse").value = client.adresse || "";
    document.getElementById("client-ville").value = client.ville || "";
  }

  dialogueClient.showModal();
  setTimeout(() => document.getElementById("client-nom").focus(), 60);
}

function enregistrerClient(evenement) {
  evenement.preventDefault();

  const id = document.getElementById("client-id").value;
  const nom = document.getElementById("client-nom").value.trim();
  const contact = document.getElementById("client-contact").value.trim();
  const email = document.getElementById("client-email").value.trim();
  const telephone = document.getElementById("client-telephone").value.trim();
  const adresse = document.getElementById("client-adresse").value.trim();
  const ville = document.getElementById("client-ville").value.trim();

  if (!nom) {
    afficherToast("Le nom du client est obligatoire.", "error");
    return;
  }

  const doublon = donneesClients.clients.some(
    client => client.nom.toLowerCase() === nom.toLowerCase() && client.id !== id
  );
  if (doublon) {
    afficherToast("Un client porte déjà ce nom.", "error");
    return;
  }

  const ancienClient = donneesClients.clients.find(client => client.id === id);
  const client = {
    id: id || uid("cli"),
    nom, contact, email, telephone, adresse, ville,
    dateCreation: ancienClient ? ancienClient.dateCreation : new Date().toISOString()
  };

  if (id) {
    const index = donneesClients.clients.findIndex(c => c.id === id);
    donneesClients.clients[index] = client;
  } else {
    donneesClients.clients.push(client);
  }

  enregistrerDonnees(donneesClients);
  dialogueClient.close();
  afficherClients();
  afficherToast(id ? "Client mis à jour avec succès." : "Nouveau client ajouté.");
}

async function gererActionsClient(evenement) {
  const bouton = evenement.target.closest("button[data-action]");
  if (!bouton) return;

  const client = donneesClients.clients.find(c => c.id === bouton.dataset.id);
  if (!client) return;

  if (bouton.dataset.action === "modifier") {
    ouvrirFormulaireClient(client);
    return;
  }

  if (bouton.dataset.action === "supprimer") {
    const confirmation = await confirmer(
      `Supprimer le client « ${client.nom} » ? Ses factures déjà émises seront conservées.`,
      "Supprimer ce client",
      "Supprimer"
    );
    if (!confirmation) return;

    donneesClients.clients = donneesClients.clients.filter(c => c.id !== client.id);
    enregistrerDonnees(donneesClients);
    afficherClients();
    afficherToast("Client supprimé. Les factures existantes sont conservées.");
  }
}
