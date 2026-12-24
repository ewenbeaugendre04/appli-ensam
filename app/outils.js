"use strict";
// Onglet Outils : ce qu'Ewen travaille pour l'entreprise (structures, vibrations, interaction fluide-structure,
// culture nucléaire), des bases de maths jusqu'aux applications, plus l'entraînement Python.
// Les liens viennent d'une recherche web (décembre 2026) ; leur contenu n'a pas pu être relu page par page.
// s : [titre, auteur ou éditeur, langue, ce qu'on y trouve, adresse]
const PARCOURS = [
	{ id: "maths", titre: "1 · Les outils de calcul", quoi: "Dérivées partielles, gradient, divergence, rotationnel, équations différentielles, valeurs propres", s: [
		["Fonctions de plusieurs variables", "J. Royer, Toulouse (L2)", "FR", "Cours et exercices : gradient, divergence, rotationnel", "https://www.math.univ-toulouse.fr/~jroyer/TD/2015-16-L2PS/L2PS-poly.pdf"],
		["Analyse vectorielle (MT22, ch. 2)", "UTC", "FR", "Cours puis exercices corrigés", "https://moodle.utc.fr/file.php/334/cours/MT22chap2.pdf"],
		["Équations différentielles 18.03SC", "MIT OpenCourseWare", "EN", "Cours en autonomie, problèmes avec solutions", "https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/"],
		["Exercices d'équations différentielles", "Hulin, Paris-Saclay", "FR", "Recueil d'exercices (niveau L3)", "https://www.imo.universite-paris-saclay.fr/~hulin/poly-exos-EDO.pdf"],
		["Calcul à plusieurs variables 18.02SC", "MIT OpenCourseWare", "EN", "Vidéos et exercices", "https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/pages/syllabus"],
		["Algèbre linéaire 18.06SC (G. Strang)", "MIT Open Learning Library", "EN", "Matrices, valeurs et vecteurs propres", "https://openlearninglibrary.mit.edu/courses/course-v1:OCW+18.06SC+2T2019/courseware/6670ca9f3935401ca533665f44acedad/c21652b2c14540c69346d3d371da3026/"],
	] },
	{ id: "mmc", titre: "2 · Milieux continus, solides et fluides", quoi: "Contraintes, déformations, lois de comportement, équations de conservation", s: [
		["Mécanique des milieux continus", "N. Moës, Centrale Nantes (HAL)", "FR", "Cours d'ingénieur complet", "https://hal.science/cel-00612360"],
		["Mécanique des milieux continus", "O. Thual, ENSEEIHT", "FR", "Cours", "https://pedagotech.inp-toulouse.fr/JPP/121018/res/00mmc.pdf"],
		["Exercices corrigés associés", "O. Thual, ENSEEIHT", "FR", "Recueil avec corrigés", "https://pedagotech.inp-toulouse.fr/JPP/121018/res/00ECC-all.pdf"],
	] },
	{ id: "vib", titre: "3 · Vibrations", quoi: "Un degré de liberté (libre, amorti, forcé), puis N degrés de liberté et modes propres", s: [
		["Polycopié de vibrations", "Université de Saïda", "FR", "1 et 2 degrés de liberté, solutions détaillées", "https://adminbupgrs.univ-saida.dz/opac_css/doc_num.php?explnum_id=1022"],
		["Engineering Dynamics 2.003SC", "MIT OpenCourseWare", "EN", "Lagrange, modes propres, problèmes corrigés", "https://ocw.mit.edu/courses/2-003sc-engineering-dynamics-fall-2011/"],
	] },
	{ id: "dyn", titre: "4 · Dynamique des structures", quoi: "Structures continues (poutres, plaques), analyse modale, réponse à une excitation, séisme", s: [
		["Dynamique des structures", "L. Champaney (ressource UNIT)", "FR", "Cours, exercices et corrigés", "https://www.enseignementsup-recherche.gouv.fr/ressources-pedagogiques/notice/view/oai%253Awww.unit.eu%253Aunit-ori-wf-1-4029"],
		["Analyse des structures II", "Université de Liège", "FR", "Polycopié pour aller plus loin", "https://orbi.uliege.be/bitstream/2268/130616/1/AnalyseDesStructuresII_2017.pdf"],
		["Règle de sûreté RFS 2001-01 (séisme)", "ASN", "FR", "Définir les mouvements sismiques d'une installation nucléaire", "https://annual-report.asn.fr/content/download/53897/file/RFS-2001-01.pdf"],
	] },
	{ id: "aster", titre: "5 · Calcul numérique avec Code_Aster", quoi: "Éléments finis, analyse modale et dynamique avec l'outil d'EDF", s: [
		["Supports de formation officiels", "Code_Aster (EDF R&D)", "FR", "Cours et TP, dont analyse dynamique", "https://code-aster.org/spip.php?article592="],
		["U2.06.01 · Faire une analyse modale", "Documentation Code_Aster", "FR", "Démarche pas à pas", "https://ericca.uqtr.ca/fr13.6/man_u/u2/u2.06.01.pdf"],
	] },
	{ id: "ifs", titre: "6 · Interaction fluide-structure", quoi: "Masse ajoutée, couplages, instabilité fluide-élastique, excitation par l'écoulement", s: [
		["Fundamentals of Fluid-Solid Interactions", "E. de Langre, École polytechnique (Coursera)", "EN", "Le cours de référence pour débuter, avec exercices (essai gratuit ou audit)", "https://www.coursera.org/learn/fluid-solid-interaction"],
		["U2.06.14 · Interaction fluide-structure", "Documentation Code_Aster", "FR", "Les méthodes utilisées en calcul (masse ajoutée…)", "https://ericca.uqtr.ca/fr13.6/man_u/u2/u2.06.14.pdf"],
		["R4.07.04 · Vibrations sous écoulement", "Documentation Code_Aster", "FR", "Tubes de générateur de vapeur : forces fluides", "https://ericca.uqtr.ca/fr12.4/man_r/r4/r4.07.04.pdf"],
		["Vibrations de faisceaux de tubes (thèse, 2012)", "Desbonnets, CEA Saclay", "FR", "Niveau avancé : cœurs et générateurs de vapeur", "https://www-cast3m.cea.fr/html/Theses_Cast3M/These_DESBONNETS.pdf"],
	] },
	{ id: "nuc", titre: "7 · Culture des centrales nucléaires", quoi: "Le parc français, le fonctionnement d'un réacteur à eau pressurisée, la sûreté", s: [
		["Le parc nucléaire français", "Connaissance des Énergies", "FR", "Fiche d'entrée en matière", "https://www.connaissancedesenergies.org/fiche-pedagogique/parc-nucleaire-francais"],
		["Nuclear energy in 14 questions", "CEA (2021)", "EN", "Les notions de base (chiffres antérieurs à l'EPR)", "https://www.cea.fr/english/Pages/News/nuclear-energy-in-14-questions.aspx"],
		["Éléments de sûreté nucléaire : les réacteurs à eau sous pression", "IRSN", "FR", "L'ouvrage complet, chapitre par chapitre (sommaire)", "https://www.irsn.fr:443/FR/Larecherche/publications-documentation/collection-ouvrages-IRSN/Documents/Element%20s%C3%BBret%C3%A9%20REP%20sommaire.pdf"],
		["Notions de physique des REP (chapitre 5)", "IRSN", "FR", "Comment fonctionne le cœur", "https://www.irsn.fr:443/FR/Larecherche/publications-documentation/collection-ouvrages-IRSN/Documents/Element%20s%C3%BBret%C3%A9%20REP%20chapitre%205.pdf"],
		["Rapport annuel 2025, chapitre 8", "ASNR", "FR", "Les réacteurs et leurs réexamens de sûreté", "https://www.asnr.fr/sites/asnr/files/2026-05/Chapitre-08_Rapport-ASNR-2025.pdf"],
	] },
	{ id: "nucmeca", titre: "8 · Mécanique des structures nucléaires", quoi: "Là où tout se rejoint : composants de réacteur et vibrations induites par l'écoulement", s: [
		["Structural Mechanics in Nuclear Power Technology 22.314J", "MIT OpenCourseWare", "EN", "Notes de cours, dont vibrations sous écoulement", "https://ocw.mit.edu/courses/22-314j-structural-mechanics-in-nuclear-power-technology-fall-2006/resources/v_1"],
		["Flow-induced vibration of reactor components", "Argonne National Laboratory (OSTI)", "EN", "Exemples réels et mécanismes d'excitation", "https://www.osti.gov/biblio/6060716"],
	] },
];

const OUTILS = { fait: null, ouvert: null };
async function chargerOutils() {
	OUTILS.fait = (await lire("outils.json", {})).fait || {};
	store.set("ae.outils", OUTILS.fait);
}
// outils.js est chargé avant app.js : le stockage local n'est lu qu'au premier affichage
const outilsFaits = () => (OUTILS.fait ||= store.get("ae.outils", {}));

function vueOutils() {
	if (PY.ouvert) return vuePython();
	const drive = S.data.config.outils?.drive || "";
	const mesCours = chapitresDe("outils");
	outilsFaits();
	const total = PARCOURS.reduce((a, m) => a + m.s.length, 0), faits = PARCOURS.reduce((a, m) => a + m.s.filter((x) => OUTILS.fait[x[4]]).length, 0);
	return `<div class="grille deux">
		<div class="grille">
			<div class="ligne cliquable py-entree" data-py-module><div class="py-logo">🐍</div><div class="corps"><div class="t">Python · Salome-Meca &amp; Code_Aster</div><div class="s">Exercices en direct, corrigés, avec résultats et graphiques</div></div><div class="petit">›</div></div>
			<section class="carte"><h2>Mes cours d'entreprise</h2>
				${drive ? `<div class="liens"><a href="${h(drive)}" target="_blank" rel="noopener">📂 Dossier sur le Drive</a></div>` : '<p class="petit">Crée le dossier dans ton Drive, puis colle son lien ici.</p>'}
				${mesCours.length ? `${mesCours.map(ligneChapitre).join("")}<div class="r-actions"><button class="bouton plein" data-r-session="outils">🔀 Session Outils</button></div>` : '<p class="vide">Pas encore de fiche tirée de tes cours.</p>'}
				<details class="petit" ${drive ? "" : "open"}><summary>${drive ? "Changer le dossier" : "Lien du dossier"}</summary>
					<input id="outils-drive" type="url" autocomplete="off" value="${h(drive)}" placeholder="https://drive.google.com/drive/folders/…">
					<div class="actions"><button class="bouton" data-outils-drive>Enregistrer</button></div></details>
			</section>
		</div>
		<div class="grille">
			<section class="carte"><h2>Parcours, des bases à l'application</h2><p class="petit">${faits} / ${total} ressources terminées. Coche celles que tu as travaillées.</p><div class="r-barre"><span style="width:${Math.round((100 * faits) / total)}%"></span></div></section>
			${PARCOURS.map((m) => `<details class="carte outil" data-module="${h(m.id)}" ${OUTILS.ouvert === m.id ? "open" : ""}><summary><span><span class="ue-nom">${h(m.titre)}</span><br><span class="petit">${h(m.quoi)}</span></span><span class="petit">${m.s.filter((x) => OUTILS.fait[x[4]]).length}/${m.s.length}</span></summary>
				${m.s.map(([titre, qui, langue, contenu, url]) => `<div class="ligne ${OUTILS.fait[url] ? "fait" : ""}"><input type="checkbox" class="coche" data-outils-fait="${h(url)}" ${OUTILS.fait[url] ? "checked" : ""} aria-label="Terminé : ${h(titre)}"><div class="corps"><div class="t"><a href="${h(url)}" target="_blank" rel="noopener">${h(titre)}</a></div><div class="s">${h(qui)} · ${h(langue)} · ${h(contenu)}</div></div></div>`).join("")}
			</details>`).join("")}
		</div>
	</div>`;
}

document.addEventListener("toggle", (e) => {
	const d = e.target;
	if (!d.matches?.("details.outil")) return;
	if (d.open) OUTILS.ouvert = d.dataset.module; else if (OUTILS.ouvert === d.dataset.module) OUTILS.ouvert = null;
}, true);
document.addEventListener("change", (e) => {
	const url = e.target.dataset?.outilsFait;
	if (!url) return;
	const le = e.target.checked ? new Date().toISOString() : null;
	const applique = (f) => { const n = { ...f }; if (le) n[url] = le; else delete n[url]; return n; };
	OUTILS.fait = applique(outilsFaits());
	store.set("ae.outils", OUTILS.fait);
	rendre();
	modifier("outils.json", "outils", (o) => ({ ...o, fait: applique(o.fait || {}) }), "Parcours Outils", { defaut: {}, sansSynchro: true }).catch(() => alerteDouce("Non enregistré (hors ligne ?)."));
});
document.addEventListener("click", (e) => {
	if (!e.target.closest("[data-outils-drive]")) return;
	const drive = $("#outils-drive").value.trim();
	if (drive && !/^https:\/\/drive\.google\.com\//.test(drive)) return alerteDouce("Colle un lien qui commence par https://drive.google.com/");
	document.activeElement?.blur();
	action(() => modifier("config.json", "config", (c) => ({ ...c, outils: { ...(c.outils || {}), drive } }), "Dossier Drive des Outils", { sansSynchro: true }));
});
