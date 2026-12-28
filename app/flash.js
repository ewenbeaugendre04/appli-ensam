"use strict";
// Onglet Flash : des cartes courtes à faire défiler, sans rien répondre. Elles reviennent régulièrement ;
// « Ne plus poser » retire une carte. Rien ne compte dans la maîtrise des chapitres.
// Le début du fichier (fabrication des cartes et du texte lu) sert aussi à tools/voix.js.

const DIT = { alpha: "alpha", beta: "bêta", gamma: "gamma", delta: "delta", varepsilon: "epsilon", zeta: "zêta", eta: "êta", theta: "thêta", lambda: "lambda", mu: "mu", nu: "nu", xi: "ksi", pi: "pi", rho: "rô", sigma: "sigma", tau: "tau", varphi: "phi", psi: "psi", omega: "oméga", Delta: "delta", Omega: "oméga", Sigma: "somme", Phi: "phi", partial: "d rond", nabla: "nabla", cdot: "fois", times: "fois", int: "intégrale de", sum: "somme des", infty: "l'infini", sin: "sinus", cos: "cosinus", tan: "tangente", ln: "logarithme de", log: "log de", exp: "exponentielle de", det: "déterminant" };

const RELATIONS = { "\\approx": "environ égal à", "\\Rightarrow": "donc", "\\to": "vers", "\\quad": ",", "\\qquad": ",", "\\le": "inférieur ou égal à", "\\ge": "supérieur ou égal à", "\\neq": "différent de", "\\pm": "plus ou moins", "\\wedge": "vectoriel", "<": "inférieur à", ">": "supérieur à" };
// Une formule dite en français : on coupe aux relations, puis on lit chaque membre
function direFormule(tex, lire) {
	const morceaux = String(tex).split(/(\\(?:approx|Rightarrow|to|qquad|quad|le|ge|neq|pm|wedge)(?![A-Za-z])|<|>)/);
	if (morceaux.length > 1) return morceaux.map((m) => RELATIONS[m] || (m.trim() ? direFormule(m, lire) : "")).join(" ");
	const mots = (row) => row.map((n) => {
		if (n.t === "s") return n.v.startsWith("\\") ? DIT[n.v.slice(1)] || n.v.slice(1) : ({ "-": "moins", "+": "plus", "=": "égale", "/": "sur", "(": ",", ")": ",", "|": "", "'": "prime" })[n.v] ?? n.v;
		const c = n.c.map(mots);
		if (n.t === "frac") return `${c[0]} sur ${c[1]},`;
		if (n.t === "sqrt") return `racine de ${c[0]},`;
		if (n.t === "pow") return c[0] === "2" ? "au carré" : c[0] === "3" ? "au cube" : `puissance ${c[0]}`;
		if (n.t === "sub") return c[0];
		return `${c[0]} ${n.t === "dot" ? "point" : "deux points"}`;
	}).join(" ").replace(/(\d) (?=\d)/g, "$1").replace(/(\d) , (?=\d)/g, "$1 virgule ");
	try { return mots(lire(tex)); }
	catch { return tex.replace(/\\(?:text|mathrm)\{([^}]*)\}/g, "$1").replace(/\\([A-Za-z]+)/g, (m, c) => ` ${DIT[c] || ""} `).replace(/[{}_^\\]/g, " "); }
}
const UNITES = [["kg/m³", "kilos par mètre cube"], ["kg/s", "kilos par seconde"], ["m³/h", "mètres cubes par heure"], ["m³/s", "mètres cubes par seconde"], ["m/s²", "mètres par seconde carrée"], ["m/s", "mètres par seconde"], ["rad/s", "radians par seconde"], ["N/m²", "newtons par mètre carré"], ["N/m", "newtons par mètre"], ["Pa·s", "pascals secondes"], ["L/s", "litres par seconde"], ["A/s", "ampères par seconde"], ["V/s", "volts par seconde"], ["MPa", "mégapascals"], ["GPa", "gigapascals"], ["Pa", "pascals"], ["MeV", "méga électron-volts"], ["m²", "mètres carrés"], ["m³", "mètres cubes"], ["µF", "microfarads"], ["kΩ", "kilo-ohms"], ["Ω", "ohms"], ["kWh", "kilowattheures"], ["°C", "degrés"]];
const UNITE_RE = new RegExp(`(?<![A-Za-zÀ-ÿ])(${UNITES.map(([u]) => u.replace(/[/·]/g, "\\$&")).join("|")})(?![A-Za-zÀ-ÿ²³/])`, "g");
// Texte affiché → morceaux à lire : [langue, texte]. En anglais, ce qui est en *italique* est lu avec la voix anglaise.
function aDire(texte, anglais, lire) {
	const net = String(texte || "").replace(/\$\$?([^$]+)\$\$?/g, (m, t) => ` ${direFormule(t, lire)} `)
		.replace(/^###?\s*/gm, "").replace(/^\s*[-•]\s+/gm, "").replace(/`/g, "").replace(/\*\*/g, "").replace(/[→⇒]/g, ", ").replace(/≈/g, " environ ").replace(/[«»]/g, "");
	const out = [];
	net.split(/(\*[^*\n]+\*)/).forEach((m) => {
		const en = anglais && /^\*[^*]+\*$/.test(m);
		let t = m.replace(/\*/g, "").replace(/\s*\n+\s*/g, ". ").replace(/([.:!?,;])(\s*\.)+/g, "$1").replace(/\s+/g, " ").trim();
		if (!en) t = t.replace(UNITE_RE, (u) => UNITES.find(([x]) => x === u)[1]);
		t = t.replace(/\s+,/g, ",").replace(/,(\s*,)+/g, ",").replace(/,\s*\./g, ".");
		if (/[A-Za-zÀ-ÿ0-9]/.test(t)) out.push([en ? "en" : "fr", t]);
	});
	return out;
}
function empreinte(segments) {
	let h = 2166136261;
	for (const c of JSON.stringify(segments)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
	return h.toString(16).padStart(8, "0");
}
const sections = (texte) => String(texte || "").split(/^###\s+/m).slice(1).map((s) => { const [titre, ...reste] = s.split("\n"); return { titre: titre.trim(), corps: reste.join("\n").trim() }; }).filter((s) => s.corps && !/^Notations/.test(s.titre));

// Environ 30 secondes de lecture par carte : le reste passe dans « En savoir plus »
function couper30s(c) {
	if (!c.corps || c.corps.length <= 600) return c;
	const lignes = c.corps.split("\n");
	let n = 0, i = 0;
	while (i < lignes.length && (i === 0 || n + lignes[i].length <= 600)) n += lignes[i++].length;
	if (i >= lignes.length) return c;
	return { ...c, corps: lignes.slice(0, i).join("\n"), plus: [lignes.slice(i).join("\n"), c.plus].filter(Boolean).join("\n") };
}

// Toutes les cartes d'un chapitre. `illustrations` (par carte) ajoute équations et schéma : affichés, pas lus.
function cartesDeChapitre(ch, lire) {
	const anglais = ch.ue === "Anglais", out = [];
	const ajoute = (k, type, c, auto = {}, origine = {}) => {
		const lu = [c.titre, c.formule ? `$${c.formule}$` : "", c.corps].filter(Boolean).join(".\n");
		const dit = aDire(lu.length > 700 ? lu.slice(0, lu.lastIndexOf(" ", 700)) : lu, anglais, lire);
		// la syntaxe LaTeX ne se lit pas à voix haute ; les fiches de LV1 mêlent anglais et français sans repère
		const muette = ch.ue === "LV1" || dit.some(([, t]) => t.includes("\\"));
		const illus = ch.illustrations?.[k] || {};
		out.push({ k: `${ch.id}:${k}`, ch: ch.id, ue: ch.ue, chapitre: ch.titre, type, ...couper30s(c), eq: illus.eq || auto.eq || [], schema: illus.schema || auto.schema || null, fiche: origine.fiche || "", source: origine.source || "", dit, son: muette ? "" : empreinte(dit) });
	};
	const schemaDe = (it) => (it.schema ? [it.schema, it.schemaLegende || ""] : null);
	for (const it of ch.items || []) {
		if (it.masque) continue;
		const auto = { eq: it.eq ? [it.eq] : [], schema: schemaDe(it) };
		const origine = { source: it.source || "", fiche: it.type === "fiche" ? it.titre || "" : "" };
		if (it.type === "flash") ajoute(it.id, "Question", { titre: it.recto, corps: it.verso, plus: it.aide?.simple || "" }, auto, origine);
		else if (it.type === "definition") ajoute(it.id, "Définition", { titre: it.terme, corps: it.definition, plus: it.aide?.simple || "" }, auto, origine);
		else if (it.type === "equation") ajoute(it.id, "Équation", { titre: it.nom, formule: it.formule, corps: it.aide?.simple || it.quand || "", plus: it.aide?.exemple ? `### Exemple\n${it.aide.exemple}` : "" }, { eq: [{ formule: it.formule, lettres: it.variables || [] }], schema: schemaDe(it) }, origine);
		else if (it.type === "fiche") {
			[...sections(it.contenu), ...sections(it.detail)].forEach((s, i) => ajoute(`${it.id}.s${i}`, "Le cours", { titre: s.titre, corps: s.corps }, {}, origine));
			(it.equations || []).forEach((e, i) => ajoute(`${it.id}.e${i}`, "Équation", { titre: e.nom, formule: e.formule, corps: e.phenomene, plus: [e.variation ? `### Quand on fait varier\n${e.variation}` : "", e.exemple ? `### Exemple\n${e.exemple}` : ""].filter(Boolean).join("\n") }, { eq: [e], schema: schemaDe(it) }, origine));
		}
	}
	return out;
}
// L'image d'une carte : un mot du titre d'abord ; sinon un mot du texte, si la carte n'a pas déjà de schéma
function imagePour(c, images) {
	if (c.ue === "Anglais" || c.ue === "LV1") return null;
	// le mot doit commencer là (« résoudre » n'est pas une soudure)
	const re = (i) => new RegExp(`(?<![a-zà-ÿ])(?:${i.motif})`, "i");
	return images.find((i) => re(i).test(c.titre)) || (!c.schema && images.find((i) => re(i).test(c.corps || ""))) || null;
}
if (typeof module !== "undefined") module.exports = { imagePour, cartesDeChapitre, direFormule, aDire, empreinte };

// ---------- Écran ----------
const FL = { file: [], revenir: [], recents: [], n: 0, cartes: null, sons: typeof store !== "undefined" ? store.get("ae.sons", {}) : {}, images: typeof store !== "undefined" ? store.get("ae.images", []) : [], joue: null, obs: null, minuteur: null };

// Semestre en cours, entreprise ; l'anticipation tant que le semestre en cours n'a pas encore de cours
function paquetFlash() {
	const cours = chapitresDe(semestreActuel()).filter((c) => !c.partiel);
	const anciens = semestresArchives().flatMap((s) => chapitresDe(s)).filter((c) => !c.partiel);
	const sources = { cours, entreprise: chapitresDe("entreprise"), anticipation: cours.length ? [] : chapitresDe("anticipation"), anciens };
	const inutiles = new Set((S.data.revision?.signalements || []).filter((x) => x.raison === "inutile" && x.statut !== "garde").map((x) => x.cle));
	const m = new Map();
	for (const [src, chs] of Object.entries(sources)) for (const ch of chs) for (const c of cartesDeChapitre(ch, lireLatex)) if (!inutiles.has(c.k)) m.set(c.k, { ...c, src, image: imagePour(c, FL.images) });
	return m;
}
const etatFlash = () => (S.data.revision.flash ||= store.get("ae.flash", {}));
const fusionFlash = (a = {}, b = {}) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) if (!out[k] || (v.d || "") > (out[k].d || "")) out[k] = v; return out; };
function noterFlash(k, e) {
	const etat = etatFlash(), avant = etat[k];
	if (e === "v" && avant) e = avant.e;
	etat[k] = { e, n: (avant?.n || 0) + 1, d: new Date().toISOString() };
	store.set("ae.flash", etat);
	clearTimeout(FL.minuteur);
	FL.minuteur = setTimeout(() => {
		const local = etatFlash();
		modifier("revision/flash.json", "flash", (d) => fusionFlash(d, local), "Cartes flash vues", { cible: "revision", defaut: {}, sansSynchro: true }).catch(() => {});
	}, 8000);
}
const retiree = (x) => x?.e === "x" || x?.e === "c";
const POIDS = { cours: 3, entreprise: 3, anticipation: 3, anciens: 2 };
// La carte suivante : surtout du neuf, et une carte déjà vue (la plus ancienne) toutes les quatre
function suivante() {
	const etat = etatFlash(), ok = (k) => !retiree(etat[k]) && !FL.recents.includes(k);
	const libres = [...FL.cartes.keys()].filter(ok), neuves = libres.filter((x) => !etat[x]);
	const hasard = (l) => l[Math.floor(Math.random() * l.length)];
	const reprise = () => hasard(libres.filter((x) => etat[x]).sort((a, b) => etat[a].d.localeCompare(etat[b].d)).slice(0, 15));
	let k = null;
	if (++FL.n % 4 === 0) k = reprise();
	if (!k && neuves.length) {
		const srcs = [...new Set(neuves.map((x) => FL.cartes.get(x).src))];
		const src = hasard(srcs.flatMap((s) => Array(POIDS[s] || 1).fill(s)));
		k = hasard(neuves.filter((x) => FL.cartes.get(x).src === src));
	}
	k ||= reprise();
	if (!k) { FL.recents = []; return null; }
	FL.recents = [...FL.recents, k].slice(-Math.min(15, Math.floor(FL.cartes.size / 2)));
	return FL.cartes.get(k);
}
// Une équation : sa forme, puis chaque symbole avec son sens et son unité
function blocEq(e, dejaLa) {
	const lignes = (e.lettres || []).map(([s, sens, u]) => `<tr><td>${inline(h(s))}</td><td>${inline(h(sens))}</td><td>${u && !/^[—–-]$/.test(u) ? inline(h(u)) : ""}</td></tr>`).join("");
	return `<div class="fc-eq">${e.formule && e.formule !== dejaLa ? `<div class="r-formule">$$${h(e.formule)}$$</div>` : ""}${lignes ? `<table><tr><th>Symbole</th><th>Ce que c'est</th><th>Unité</th></tr>${lignes}</table>` : ""}</div>`;
}
const boutonRetirer = (c, retire) => `<button type="button" class="fc-retirer" data-fc-retirer="${h(c)}">${retire ? "Annuler" : "Ne plus poser"}</button>`;
// D'où vient la carte : quel cours, quel semestre, quel chapitre
function origineCarte(c) {
	const ch = R.chap[c.ch] || {};
	const nomsEntreprise = { Culture: "culture du nucléaire", "Nucléaire": "physique et technologie nucléaires" };
	const matiere = c.src === "entreprise" && nomsEntreprise[c.ue] ? nomsEntreprise[c.ue] : ch.matiere && ch.matiere !== c.ue ? `${c.ue} · ${ch.matiere}` : uesToutes().find((u) => u.code === c.ue)?.nom ? `${c.ue} (${uesToutes().find((u) => u.code === c.ue).nom})` : c.ue;
	const d = { entreprise: "Cours d'entreprise", anticipation: "Anticipation du semestre 6", anciens: `Cours du ${nomSemestre(ch.semestre || "S5").toLowerCase()}`, cours: `Cours du ${nomSemestre(semestreActuel()).toLowerCase()}` }[c.src];
	const lignes = [`<b>${h(d)} : ${h(matiere)}</b>`, `Chapitre : ${inline(h(c.chapitre))}`];
	if (c.fiche && c.fiche !== c.titre) lignes.push(`Partie : ${inline(h(c.fiche))}`);
	if (c.source && !/^Complément/.test(c.source)) lignes.push(`Source : ${inline(h(c.source))}`);
	return `<div class="fc-origine">${lignes.map((l) => `<div>${l}</div>`).join("")}</div>`;
}
function carteHtml(c, cours = false) {
	const deja = (S.data.revision.signalements || []).some((x) => x.cle === c.k && x.statut === "en_attente");
	return `<article class="fc r-carte" data-fc="${h(c.k)}">
		<div class="r-tete"><div class="r-type" style="--c:var(--accent)">${h(c.type)}${c.src === "anciens" ? " · rappel" : ""}</div><div class="fc-actions">${cours ? "" : boutonRetirer(c.k, false)}${deja ? '<span class="r-signale">✓ Signalé</span>' : `<button type="button" class="r-signaler" data-r-signaler="${h(c.k)}" data-apercu="${h(c.titre)}" aria-label="Signaler un problème sur cette carte">?</button>`}</div></div>
		<div class="fc-corps"><p class="fc-retiree" hidden>Retirée : cette carte ne te sera plus posée.</p>${cours ? "" : origineCarte(c)}<h3>${inline(h(c.titre))}</h3>
			${c.schema ? `<figure class="r-schema">${c.schema[0]}${c.schema[1] ? `<figcaption class="petit">${inline(h(c.schema[1]))}</figcaption>` : ""}</figure>` : ""}
			${c.formule ? `<div class="r-formule">$$${h(c.formule)}$$</div>` : ""}<div class="r-md">${md(c.corps)}</div>
			${c.image ? `<figure class="fc-image">${c.image.svg}<figcaption>${inline(h(c.image.legende))}</figcaption></figure>` : ""}
			${c.eq.map((e) => blocEq(e, c.formule)).join("")}
			${c.plus ? `<details class="r-detail"><summary>En savoir plus</summary><div class="r-md">${md(c.plus)}</div></details>` : ""}</div>
		${FL.sons[c.son] ? '<div class="fc-bas"><button type="button" class="bouton" data-fc-son aria-label="Écouter la carte">🔊 Écouter</button></div>' : ""}
	</article>`;
}
function ajouterCartes(nb) {
	const fil = $("#fc-fil");
	for (let i = 0; i < nb; i++) {
		const c = suivante();
		if (!c) { if (!fil.querySelector(".fc-fin")) fil.insertAdjacentHTML("beforeend", '<article class="fc fc-fin"><div class="fc-corps"><h3>Tu as tout vu 🎉</h3><p>Les cartes restantes viennent de passer. Reviens plus tard.</p></div></article>'); return; }
		fil.insertAdjacentHTML("beforeend", carteHtml(c));
		const el = fil.lastElementChild;
		formules(el); FL.obs.observe(el);
	}
}
function vueFlash() {
	const cartes = paquetFlash();
	const voix = store.get("ae.voix", false);
	setTimeout(demarrerFlash, 0);
	if (!cartes.size) return '<section class="carte"><p class="vide">Pas encore de carte à montrer.</p></section>';
	return `<div class="fc-haut"><button type="button" class="bouton petit-b ${voix ? "plein" : ""}" data-fc-voix>${voix ? "🔊 Voix activée" : "🔈 Voix coupée"}</button></div><div id="fc-fil" class="fc-fil"></div>`;
}
function demarrerFlash() {
	const fil = $("#fc-fil");
	if (!fil || fil.childElementCount) return;
	Object.assign(FL, { cartes: paquetFlash(), recents: [], n: 0 });
	FL.obs?.disconnect();
	FL.obs = new IntersectionObserver((es) => es.forEach((e) => {
		if (!e.isIntersecting) return;
		const el = e.target, k = el.dataset.fc;
		if (!el.dataset.vu) { el.dataset.vu = 1; noterFlash(k, "v"); }
		if (fil.lastElementChild === el || fil.lastElementChild.previousElementSibling === el) ajouterCartes(3);
		if (store.get("ae.voix", false)) lireCarte(k); else couper();
	}), { root: fil, threshold: 0.6 });
	const nav = window.innerHeight - $("#onglets").getBoundingClientRect().top;
	fil.style.height = `${Math.max(320, window.innerHeight - fil.getBoundingClientRect().top - nav - 34)}px`;
	ajouterCartes(4);
}

// ---------- Voix (fichiers enregistrés à l'avance dans le dépôt de données) ----------
const lecteur = typeof Audio !== "undefined" ? new Audio() : null;
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let deverrouille = false;
function deverrouiller() { if (!deverrouille && lecteur) { lecteur.src = SILENCE; lecteur.play().catch(() => {}); deverrouille = true; } }
function couper() { FL.joue = null; lecteur?.pause(); }
const fichiers = new Map();
function chargerSon(son) {
	if (!fichiers.has(son)) fichiers.set(son, api(`repos/${DATA_REPO}/contents/audio/${son}.mp3`, { headers: { Accept: "application/vnd.github.raw+json" } })
		.then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
		.then((b) => URL.createObjectURL(new Blob([b], { type: "audio/mpeg" }))).catch((e) => { fichiers.delete(son); throw e; }));
	return fichiers.get(son);
}
async function lireCarte(k) {
	const c = FL.cartes?.get(k);
	if (!c || !FL.sons[c.son] || !lecteur) return couper();
	FL.joue = k;
	try {
		const url = await chargerSon(c.son);
		if (FL.joue !== k) return;
		lecteur.src = url; await lecteur.play();
		const apres = document.querySelector(`[data-fc="${CSS.escape(k)}"]`)?.nextElementSibling?.dataset.fc;
		if (apres && FL.sons[FL.cartes.get(apres)?.son]) chargerSon(FL.cartes.get(apres).son).catch(() => {});
	} catch { if (FL.joue === k) alerteDouce("Lecture impossible : touche 🔊 pour réessayer."); }
}
async function chargerFlash() {
	const distant = await lire("revision/flash.json", {}).catch(() => ({}));
	S.data.revision.flash = fusionFlash(distant, store.get("ae.flash", {}));
	FL.sons = await lire("audio/index.json", {}).catch(() => store.get("ae.sons", {}));
	store.set("ae.sons", FL.sons);
	FL.images = await lire("revision/images.json", []).catch(() => store.get("ae.images", []));
	store.set("ae.images", FL.images);
}
if (typeof document !== "undefined") document.addEventListener("click", (e) => {
	const b = e.target.closest("[data-fc-voix],[data-fc-son],[data-fc-retirer]");
	if (!b) return;
	const carte = b.closest(".fc");
	if ("fcVoix" in b.dataset) {
		const voix = !store.get("ae.voix", false);
		store.set("ae.voix", voix); deverrouiller();
		b.classList.toggle("plein", voix); b.textContent = voix ? "🔊 Voix activée" : "🔈 Voix coupée";
		const fil = $("#fc-fil"), vue = [...fil.children].find((c) => Math.abs(c.offsetTop - fil.offsetTop - fil.scrollTop) < c.offsetHeight / 2);
		if (voix && vue) lireCarte(vue.dataset.fc); else couper();
	} else if ("fcSon" in b.dataset) {
		deverrouiller();
		if (FL.joue === carte.dataset.fc && !lecteur.paused) couper(); else lireCarte(carte.dataset.fc);
	} else {
		// « Annuler » au second appui : la carte redevient une carte vue
		const k = carte.dataset.fc, retirer = !retiree(etatFlash()[k]);
		noterFlash(k, retirer ? "x" : "o");
		b.textContent = retirer ? "Annuler" : "Ne plus poser";
		carte.querySelector(".fc-retiree").hidden = !retirer;
		carte.querySelector(".fc-corps").scrollTop = 0;
	}
});
