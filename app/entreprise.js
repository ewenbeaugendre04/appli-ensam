"use strict";
// Onglet Entreprise : même fonctionnement que Réviser (fiches, cartes, exercices, sessions), sur les chapitres
// « entreprise: true » du dépôt de données, groupés par matière, plus l'entraînement Python.

const MATIERES_ENT = ["Maths", "LaTeX", "Mécanique", "Milieux continus", "Vibrations", "Dynamique des structures", "Fluide-structure", "Nucléaire", "Culture"];

function vueEntreprise() {
	if (PY.ouvert) return vuePython();
	const chs = chapitresDe("entreprise");
	const its = itemsDe(chs).filter((x) => RECALL.includes(x.it.type) || EXOS.includes(x.it.type));
	const dus = its.filter((x) => estDu(x.k)).length;
	const drive = S.data.config.entreprise?.drive || "";
	const parUe = {};
	const rang = (u) => { const i = MATIERES_ENT.indexOf(u); return i < 0 ? 99 : i; };
	for (const ch of [...chs].sort((a, b) => rang(a.ue) - rang(b.ue) || (a.ordre || 0) - (b.ordre || 0))) (parUe[ch.ue] ||= []).push(ch);
	return `<div class="grille deux">
		<div class="grille">
			${chs.length ? `<div class="hero r-hero" data-r-session="ent:dus">
				<div class="eti">Aujourd'hui</div>
				<div class="nom">${dus ? `${Math.min(20, dus)} à revoir aujourd'hui` : "Tout est à jour 🎉"}</div>
				<div class="info">Session de 20 max. Ce que tu oublies revient plus souvent. Maîtrise globale ${preparation(chs)} %.</div>
			</div>
			<div class="rang"><button class="bouton large" data-r-session="formules:entreprise">✏️ Écrire les formules</button></div>
			<div class="rang"><button class="bouton large" data-r-session="ent:comprendre">🔬 Comprendre</button><button class="bouton large" data-r-session="ent:melange">🔀 Session mélangée</button></div>` : '<section class="carte"><p class="vide">Aucune fiche pour l\'instant.</p></section>'}
			<div class="ligne cliquable py-entree" data-py-module><div class="py-logo">🐍</div><div class="corps"><div class="t">Python · Salome-Meca &amp; Code_Aster</div><div class="s">Exercices en direct, corrigés, avec résultats et graphiques</div></div><div class="petit">›</div></div>
			<section class="carte"><h2>Mes cours d'entreprise</h2>
				${drive ? `<div class="liens"><a href="${h(drive)}" target="_blank" rel="noopener">📂 Dossier sur le Drive</a></div>` : '<p class="petit">Dépose tes PDF dans un dossier du Drive et colle son lien ici : ils serviront à compléter les fiches.</p>'}
				<details class="petit"><summary>${drive ? "Changer le dossier" : "Ajouter le lien du dossier"}</summary>
					<input id="ent-drive" type="url" autocomplete="off" value="${h(drive)}" placeholder="https://drive.google.com/drive/folders/…">
					<div class="actions"><button class="bouton" data-ent-drive>Enregistrer</button></div></details>
			</section>
		</div>
		<div class="grille">${cartesUe(parUe)}</div>
	</div>`;
}

document.addEventListener("click", (e) => {
	if (!e.target.closest("[data-ent-drive]")) return;
	const drive = $("#ent-drive").value.trim();
	if (drive && !/^https:\/\/drive\.google\.com\//.test(drive)) return alerteDouce("Colle un lien qui commence par https://drive.google.com/");
	document.activeElement?.blur();
	action(() => modifier("config.json", "config", (c) => ({ ...c, entreprise: { ...(c.entreprise || {}), drive } }), "Dossier Drive Entreprise", { sansSynchro: true }));
});
