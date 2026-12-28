"use strict";
// Des cartes qu'on fait glisser d'un doigt : sessions de révision et lecture d'un cours, et écrans matière / module.

// ---------- Paquet ----------
function deckHtml(titre, slides, sortie) {
	return `<div class="deck-tete"><button type="button" class="bouton petit-b" ${sortie}>✕</button><strong>${h(titre)}</strong><span class="petit" id="deck-n"></span></div>
		<div class="r-barre deck-barre"><span id="deck-barre"></span></div>
		<div class="deck" id="deck">${slides.map((s) => `<div class="deck-page">${s}</div>`).join("")}</div>
		<div class="deck-nav"><button type="button" class="bouton" data-r-prec aria-label="Carte précédente">‹</button><button type="button" class="bouton large" data-r-suivant>Suivant ›</button></div>`;
}
const deckPosition = (d) => Math.round(d.scrollLeft / (d.clientWidth || 1));
// `change(i)` est appelé à chaque nouvelle carte ; `total` compte les cartes sans la page de fin
function demarrerDeck(total, depart, change) {
	const d = $("#deck");
	if (!d) return;
	const nav = window.innerHeight - $("#onglets").getBoundingClientRect().top, pied = document.querySelector(".deck-nav").offsetHeight;
	d.style.height = `${Math.max(300, window.innerHeight - d.getBoundingClientRect().top - nav - pied - 44)}px`;
	let vu = -1;
	const maj = () => {
		const i = deckPosition(d);
		if (i === vu) return;
		vu = i;
		$("#deck-n").textContent = i < total ? `${i + 1}/${total}` : "";
		$("#deck-barre").style.width = `${Math.round((100 * Math.min(i, total)) / total)}%`;
		document.querySelector("[data-r-prec]").disabled = i === 0;
		$(".deck-nav").classList.toggle("fin", i >= total);
		change(i);
	};
	d.scrollLeft = depart * d.clientWidth;
	// écran tourné : on recalcule la hauteur et on reste sur la même carte
	let largeur = window.innerWidth;
	window.onresize = () => { if (!d.isConnected) window.onresize = null; else if (window.innerWidth !== largeur) { largeur = window.innerWidth; const i = vu; vu = -1; demarrerDeck(total, i, change); } };
	d.addEventListener("scroll", () => requestAnimationFrame(maj), { passive: true });
	maj();
}
function glisser(sens) {
	const d = $("#deck");
	d?.scrollTo({ left: (deckPosition(d) + sens) * d.clientWidth, behavior: "smooth" });
}
document.addEventListener("keydown", (e) => {
	if (!$("#deck") || e.target.closest("input,textarea,[contenteditable],.mf-zone")) return;
	if (e.key === "ArrowRight") glisser(1);
	if (e.key === "ArrowLeft") glisser(-1);
});

// ---------- Cours : de petites parties qui défilent ----------
const cartesDuCours = (ch) => cartesDeChapitre(ch, lireLatex).filter((c) => c.type !== "Question")
	.sort((a, b) => (a.type === "Définition") - (b.type === "Définition"))
	.map((c) => ({ ...c, image: imagePour(c, FL.images) }));
function vueCours(ch) {
	const cartes = cartesDuCours(ch);
	FL.cartes = new Map(cartes.map((c) => [c.k, c]));
	const items = ch.items || [];
	const suite = [["cartes", "🃏 Les cartes", (it) => RECALL.includes(it.type)], ["qcm", "✅ Les QCM", (it) => it.type === "qcm"], ["exos", "✍️ Les exercices", (it) => EXOS.includes(it.type) && it.type !== "qcm"]].filter((x) => items.some(x[2]));
	const fin = `<div class="r-carte deck-fin"><div class="emoji">📘</div><h3>Cours parcouru</h3><p class="petit">${h(ch.titre)}</p>${suite.map(([m, t]) => `<button type="button" class="bouton large plein" data-r-session="${m}:${h(ch.id)}">${t}</button>`).join("")}<button type="button" class="bouton large" data-r-retour>Retour au module</button></div>`;
	setTimeout(() => demarrerDeck(cartes.length, 0, () => couper()), 0);
	return deckHtml(ch.titre, [...cartes.map((c) => carteHtml(c, true)), fin], "data-r-retour");
}

// ---------- Matière puis module ----------
const TEINTES = ["#1f5ccf", "#2f6f9f", "#2e7d5b", "#b7791f", "#6b4fa0", "#c2412d", "#2b8a8a", "#9a4f7a", "#5b6b2f", "#44617a"];
const ICONES = [[/fluide-structure|fluide/i, "🌊"], [/électri/i, "⚡"], [/anglais|lv1/i, "🇬🇧"], [/math|mati$/i, "📐"], [/latex/i, "⌨️"], [/nucl|culture/i, "⚛️"], [/vibr|dynamique/i, "〰️"], [/mécanique|milieux|mmc|mdsi/i, "⚙️"], [/copi/i, "🔩"], [/orei|sgei/i, "📊"], [/repi/i, "🏭"]];
const icone = (ue) => (ue === "MATI" ? "🧪" : ICONES.find(([r]) => r.test(ue))?.[1] || "📚");
function tuilesUe(parUe) {
	return `<div class="ue-tuiles">${Object.entries(parUe).map(([ue, liste], i) => {
		const nom = liste[0]?.entreprise || liste[0]?.anticipation ? "" : uesToutes().find((x) => x.code === ue)?.nom || "";
		const m = preparation(liste);
		return `<button type="button" class="ue-tuile" data-r-ue="${h(ue)}" style="--c:${TEINTES[i % TEINTES.length]}"><span class="ue-icone">${icone(ue)}</span><b>${h(ue)}</b>${nom ? `<small>${h(nom)}</small>` : ""}<small>${liste.length} module${liste.length > 1 ? "s" : ""} · ${m}%</small><span class="r-barre"><span style="width:${m}%"></span></span></button>`;
	}).join("")}</div>`;
}
// La matière ouverte, dans la liste des chapitres affichée (semestre, dossier, anticipation ou entreprise)
function vueMatiere(chs) {
	const liste = chs.filter((c) => c.ue === R.ue && !c.partiel).sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
	if (!liste.length) { R.ue = null; return null; }
	const nom = liste[0].entreprise || liste[0].anticipation ? "" : uesToutes().find((x) => x.code === R.ue)?.nom || "";
	return `<button type="button" class="bouton petit-b" data-r-retour>‹ Matières</button>
		<section class="carte" style="margin-top:12px"><h2>${icone(R.ue)} ${h(R.ue)}${nom ? " · " + h(nom) : ""}</h2>${liste.map(ligneChapitre).join("")}</section>`;
}
function tuilesModule(ch) {
	const its = ch.items || [], n = (f) => its.filter(f).length, id = h(ch.id);
	const tuile = (attr, ic, titre, nb, unite) => (nb ? `<button type="button" class="ue-tuile" ${attr}><span class="ue-icone">${ic}</span><b>${titre}</b><small>${nb} ${unite}${nb > 1 ? "s" : ""}</small></button>` : "");
	return `<div class="ue-tuiles">
		${tuile(`data-r-cours="${id}"`, "📖", "Cours", cartesDuCours(ch).length, "carte")}
		${tuile(`data-r-session="cartes:${id}"`, "🃏", "Cartes", n((it) => RECALL.includes(it.type)), "carte")}
		${tuile(`data-r-session="qcm:${id}"`, "✅", "QCM", n((it) => it.type === "qcm"), "question")}
		${tuile(`data-r-session="exos:${id}"`, "✍️", "Exercices", n((it) => EXOS.includes(it.type) && it.type !== "qcm"), "exercice")}
		${tuile(`data-r-session="ecrire:${id}"`, "✏️", "Formules à écrire", itemsDe([ch]).filter(ecrivable).length, "formule")}
		${tuile(`data-r-session="tout:${id}"`, "🔀", "Tout le module", n((it) => it.type !== "fiche"), "élément")}
	</div>`;
}
// Sur une question : l'image, l'équation et le schéma liés, montrés avec l'explication (jamais avant la réponse)
function illusBloc(ch, it) {
	const ill = ch.illustrations?.[it.id] || {};
	const image = it.type === "fiche" ? null : imagePour({ ue: ch.ue, titre: it.recto || it.question || it.terme || it.nom || it.enonce || it.titre || "", corps: it.verso || it.definition || it.explication || "", schema: it.schema || ill.schema }, FL.images);
	return `${image ? `<figure class="fc-image">${image.svg}<figcaption>${inline(h(image.legende))}</figcaption></figure>` : ""}${!it.eq && ill.eq ? ill.eq.map((e) => blocEq(e)).join("") : ""}${ill.schema && !it.schema ? `<figure class="r-schema">${ill.schema[0]}</figure>` : ""}`;
}
