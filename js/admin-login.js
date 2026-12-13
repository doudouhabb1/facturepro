/* =========================================================
   FacturePro - Connexion administrateur (code 1234)
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  const formulaire = document.getElementById("form-admin");
  const champ = document.getElementById("code-admin");
  const erreur = document.getElementById("auth-error");
  const carte = document.querySelector(".auth-card");
  if (!formulaire || !champ) return;

  champ.focus();

  champ.addEventListener("input", function () {
    champ.value = champ.value.replace(/\D/g, "").slice(0, 4);
    if (erreur) erreur.classList.add("hidden");
  });

  formulaire.addEventListener("submit", function (evenement) {
    evenement.preventDefault();
    const code = champ.value.trim();

    if (code === CODE_ADMIN) {
      definirRole("admin");
      window.location.href = "dashboard.html";
      return;
    }

    if (erreur) erreur.classList.remove("hidden");
    champ.value = "";
    champ.focus();
    if (carte) {
      carte.classList.remove("secoue");
      void carte.offsetWidth;
      carte.classList.add("secoue");
    }
  });
});
