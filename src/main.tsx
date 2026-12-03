import "./lib/completerNavigateur";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
// 📡 Polices incluses dans l'appli : aucune dépendance à Internet pour s'afficher (2026-11-02)
import "@fontsource/tajawal/arabic-300.css";
import "@fontsource/tajawal/latin-300.css";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/latin-400.css";
import "@fontsource/tajawal/arabic-500.css";
import "@fontsource/tajawal/latin-500.css";
import "@fontsource/tajawal/arabic-700.css";
import "@fontsource/tajawal/latin-700.css";
import "@fontsource/tajawal/arabic-800.css";
import "@fontsource/tajawal/latin-800.css";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/amiri/latin-400.css";
import "@fontsource/amiri/arabic-700.css";
import "@fontsource/amiri/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";
import "@fontsource/patrick-hand/latin-ext-400.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/cinzel/latin-ext-700.css";
import "./index.css";
import { installMoodToasts } from "./lib/moodToasts";
import { rechargerUneFois } from "./lib/miseAJour";
import { installerEcouteErreurs } from "./lib/ecouteErreurs";
import { installerEnvoiJournal } from "./lib/crashLog";
import { installerRejeuAuto } from "./lib/fileHorsLigne";

// 🩺 02/12 (audit TAZ) : erreurs hors de l'écran « chat qui pleure » notées dans le Monitoring (plafonnées),
// notes faites sans réseau renvoyées au retour du réseau, et écritures hors ligne rejouées partout (pas seulement
// quand la fenêtre Convocations est ouverte).
installerEcouteErreurs();
installerEnvoiJournal();
installerRejeuAuto();

// 🔄 Un morceau de l'appli introuvable après une mise en ligne : on recharge sur la nouvelle version (2026-10-30)
// ⚠️ 22/11 : on n'« avale » l'erreur QUE si on recharge vraiment ; sinon elle remonte (l'écran « Nouvelle version » répare la
// mémoire de l'appareil). Avant, elle était avalée à chaque fois : la page recevait « rien » et plantait en boucle (Test 3).
window.addEventListener("vite:preloadError", (event) => { if (rechargerUneFois()) event.preventDefault(); });

// Émojis selon le ton, le sujet et la saison sur tous les petits messages (2026-10-19)
installMoodToasts();

const bootstrap = async () => {
  if ("serviceWorker" in navigator) {
    if (import.meta.env.PROD) {
      // ⚡ 03/12 (audit de fluidité) : installé APRÈS l'affichage de l'appli (même liste hors ligne qu'avant), pour que les 11 Mo
      // gardés sur l'appareil ne ralentissent pas la toute première ouverture. Déjà installé → il continue de servir tout de suite.
      const inscrire = () => navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => console.log("SW registered:", reg.scope))
        .catch((err) => console.log("SW registration failed:", err));
      if (document.readyState === "complete") setTimeout(inscrire, 1500);
      else window.addEventListener("load", () => setTimeout(inscrire, 1500), { once: true });
    } else {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));

        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      } catch (err) {
        console.warn("Failed to clear service worker/cache in preview:", err);
      }
    }
  }

  createRoot(document.getElementById("root")!).render(<App />);
};

bootstrap();
