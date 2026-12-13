/* =========================================================
   FacturePro - Page d'accueil : rappel de session admin
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  const zone = document.getElementById("session-admin");
  if (!zone) return;
  if (!estAdmin()) return;

  zone.classList.remove("hidden");
  const boutonSortie = document.getElementById("btn-quitter-session");
  if (boutonSortie) {
    boutonSortie.addEventListener("click", deconnecter);
  }
});
