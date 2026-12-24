# Appli ENSAM

Web app installable (iPad + iPhone) : emploi du temps Lise, partiels, tâches liées aux cours, révisions par semestre, onglet « Entreprise », écriture de formules.

## Organisation du dépôt

- `app/` : l'application (publiée sur GitHub Pages), sans étape de compilation.
  - `index.html`, `style.css`, `manifest.webmanifest`, `sw.js` (cache hors ligne), icônes.
  - `app.js` : cœur de l'appli (données, vues, agenda, tâches, partiels).
  - `revision.js` : onglet Réviser (semestre en cours, dossiers des semestres terminés).
  - `entreprise.js`, `python.js`, `py-worker.js`, `py/` : onglet Entreprise et exercices Python.
  - `maths.js` (lecture, correction, affichage des formules), `formule.js` (clavier mathématique et LaTeX).
  - Écarts entre le lien iCal et le site Lise (chargés dans cet ordre, chacun complète le précédent) :
    - `ecarts.js` : lecture de `ecarts.json` / `decisions.json`, Appliquer / Ignorer, agenda en deux demi-colonnes (Std / Lise) les jours concernés.
    - `ecarts-clic.js` : créneaux et partiels qui n'existent que sur le site (cliquables, listés dans les partiels).
    - `ecarts-choix.js` : choix de la bonne version (iCal ou Lise) depuis la fiche du cours ; pointillés, trait plein, listes filtrées ; enregistré dans `choix.json`.
    - `ecarts-infos.js` : onglet « Écarts » (verdict, explication, détails, détection des cours suspects).
- `scripts/sync.mjs` : synchro horaire Lise → calendrier, tâches et partiels → lien d'abonnement `.ics`.
- `scripts/notes.mjs` : récupération des notes Lise.
- `.github/workflows/sync.yml` : exécute les synchros toutes les 10 minutes, à chaque push et à la demande, puis publie le site.

Aucune donnée personnelle n'est stockée ici : tout est dans le dépôt privé `appli-ensam-data`,
lu avec le secret `DATA_TOKEN`.
