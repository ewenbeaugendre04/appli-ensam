---
name: appli-ensam
description: À lire avant toute modification de l'appli ENSAM (code, onglets, fiches, exercices, synchro Lise) ou de ses données de révision, et dès que l'utilisateur fait un retour sur l'application. Contient ses préférences, l'architecture, la méthode de livraison et le journal des retours à tenir à jour.
---

# Appli ENSAM

Appli d'emploi du temps et de révision d'un étudiant aux Arts et Métiers, utilisée surtout sur iPad et iPhone.

## À faire à chaque demande
1. Lire `retours.md` (à côté de ce fichier) avant de commencer, et les signalements « ? » non traités dans `revision/signalements.json` du dépôt de données : les corriger, puis noter dans `retours.md` la leçon à en tirer.
2. Faire exactement ce qui est demandé. « La même chose que X » veut dire mêmes écrans, mêmes boutons, même logique que X, pas une version simplifiée.
3. Vérifier dans un navigateur, en largeur iPad et iPhone, avec une copie des vraies données.
4. **Après chaque retour, l'ajouter à `retours.md`** (date, retour, règle à retenir). Si la règle change la façon de travailler, mettre aussi ce fichier à jour.

Ce dépôt est **public** : n'y écrire aucune donnée personnelle (nom, e-mail, notes, identifiants, liens Drive).

## Préférences constantes
- Français, tutoiement, phrases courtes. La demande est souvent dictée à l'oral : reformuler l'intention, pas les mots exacts.
- Du **contenu à lire dans l'appli** (fiches, cartes, exercices), jamais une liste de liens à la place.
- Partir des bases, avec un exemple concret, et viser la compréhension des phénomènes.
- Interface : sobre, lisible en thème clair et sombre, gros boutons tactiles.
- Voix : jamais la synthèse de l'appareil (pas assez naturelle). Seulement des fichiers enregistrés avec un modèle neuronal (`tools/voix.py`), anglais lu par une voix anglaise. Si le rendu déplaît, retirer plutôt que garder une voix médiocre.

## Architecture
- PWA en JavaScript sans compilation : `app/`, publiée sur GitHub Pages par `.github/workflows/sync.yml` à chaque push sur `main` (et toutes les 10 min).
- `app/app.js` : écrans, synchro, semestres. `app/revision.js` : moteur de révision, partagé par **Réviser** et **Entreprise** (`vueReviser(espace)`). `app/entreprise.js` : accueil de l'onglet Entreprise. `app/maths.js` : lecture et correction des formules. `app/formule.js` : clavier mathématique et LaTeX.
- Données : dépôt privé `appli-ensam-data`, lu et écrit par l'appli via l'API GitHub. Règles de rédaction des fiches : `revision/GENERATION.md` (à relire avant d'écrire du contenu).
- **Anticipation** (`"anticipation": true`) : bloc en haut de Réviser, mêmes écrans, hors des révisions du jour.
- **Flash** (`app/flash.js`) : cartes à faire défiler (entreprise, anticipation, semestre en cours, rappels des anciens semestres), environ 30 secondes chacune, sans compteur ni objectif affiché (rythme libre). Elles reviennent régulièrement ; un petit bouton « Ne plus poser » en haut les retire. Chaque carte scientifique montre l'équation, ses symboles avec unités et un schéma (champ `illustrations` du chapitre, clé = fin de la clé de carte). Des images dessinées (`revision/images.json` du dépôt de données : `{motif, legende, svg}`) s'affichent sur les cartes dont les mots correspondent ; en ajouter pour tout sujet concret. Chaque carte dit son cours, son semestre et son chapitre. État dans `revision/flash.json`, sans effet sur la maîtrise.
- **Cartes à glisser** (`app/deck.js`) : Réviser et Entreprise vont matière (tuiles) → module (tuiles : Cours, Cartes, QCM, Exercices, Formules à écrire) → paquet de cartes qu'on fait glisser. Toute nouvelle forme de révision passe par ce paquet (pas de longue liste, pas de défilement automatique façon TikTok). Images et schémas des questions : avec l'explication, après la réponse.
- **Voix** : après tout ajout ou modification de chapitre, `node tools/voix.js <données> > textes.json && python3 tools/voix.py textes.json <données> <modèles>` (voir l'en-tête de `voix.py`) ; les mp3 et `audio/index.json` vont dans le dépôt de données. En anglais, mettre l'anglais en *italique* pour qu'il soit lu par la voix anglaise.
- Semestres : chapitre sans `semestre` = S5 (archivé) ; `"entreprise": true` = onglet Entreprise.
- Ne jamais modifier `revision/progres.json` ni changer l'`id` d'un élément existant.

## Ajouter un fichier à l'appli
Le déclarer dans `app/index.html` (ordre : avant ceux qui l'utilisent) et dans `app/sw.js`, et **incrémenter le nom du cache** dans `sw.js` **et le `?v=` des scripts et du style dans `index.html`** (même numéro), sinon les appareils gardent ou mélangent l'ancienne version.

## Contenu
- Jamais la formule dans l'énoncé avant que l'étudiant ait cherché.
- Exercices courts : 1 à 3 calculs. Recalculer chaque réponse avec un script.
- Fiche : `contenu` court, puis `detail` (cours expliqué, markdown), `schema` SVG en `currentColor` et `equations` : `{nom, formule, phenomene, lettres:[[lettre, sens, unité]], variation, exemple}`. Les exercices portent `eq` (même objet) ou `aide.simple`.
- Type `formule` (`question`, `reponse` en LaTeX, `avant` facultatif, `mode: "latex"` facultatif) : vérifier que chaque réponse est lue par `maths.js`.
- Une matière par chapitre. Signaler ce qui ne vient pas d'un cours.

## Vérifier et livrer
- `node --check app/*.js`, `node tests/maths.test.js`.
- Navigateur : Playwright, en redirigeant une fausse origine vers `app/` et `api.github.com` vers un clone local des données.
- Committer sur la branche de travail. Mettre en ligne (`main`) seulement avec l'accord explicite.
- Après mise en ligne, vérifier que l'exécution GitHub Actions réussit, et dire de fermer puis rouvrir l'appli.
- La synchro Lise commite souvent sur `main` des données : `git pull --rebase` avant de pousser.

## Histoire utile
- Lise : le lien iCal est la base ; le planning du site sert à comparer (onglet Écarts), rien n'est appliqué automatiquement. La synchro garde les cours passés.
- Deux groupes (curseur Agenda/Écarts) et calendriers partageables sans tâches.
- Le calendrier « cours seulement » a été retiré.
- Révisions : répétition espacée, sessions de 20 à 25, correction immédiate, bloc « Comprendre », glossaire, encadré anglais, signalement de question, test blanc en QCM quand le partiel est un QCM.
- La génération de nuit est une tâche planifiée à part ; ne la réactiver qu'avec accord.
