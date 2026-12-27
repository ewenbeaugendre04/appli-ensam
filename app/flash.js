"use strict";
// Onglet Flash : des cartes courtes à faire défiler, sans rien répondre. « Compris » les retire,
// « Pas compris » les fait revenir. Rien ne compte dans la maîtrise des chapitres.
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

// Toutes les cartes d'un chapitre
function cartesDeChapitre(ch, lire) {
	const anglais = ch.ue === "Anglais", out = [];
	const ajoute = (k, type, c) => {
		const lu = [c.titre, c.formule ? `$${c.formule}$` : "", c.corps].filter(Boolean).join(".\n");
		const dit = aDire(lu.length > 700 ? lu.slice(0, lu.lastIndexOf(" ", 700)) : lu, anglais, lire);
		// la syntaxe LaTeX ne se lit pas à voix haute
		const muette = dit.some(([, t]) => t.includes("\\"));
		out.push({ k: `${ch.id}:${k}`, ch: ch.id, ue: ch.ue, chapitre: ch.titre, type, ...c, dit, son: muette ? "" : empreinte(dit) });
	};
	for (const it of ch.items || []) {
		if (it.masque) continue;
		if (it.type === "flash") ajoute(it.id, "Question", { titre: it.recto, corps: it.verso, plus: it.aide?.simple || "" });
		else if (it.type === "definition") ajoute(it.id, "Définition", { titre: it.terme, corps: it.definition, plus: it.aide?.simple || "" });
		else if (it.type === "equation") ajoute(it.id, "Équation", { titre: it.nom, formule: it.formule, corps: it.aide?.simple || it.quand || "", plus: (it.variables || []).map(([s, sens, u]) => `- $${s}$ : ${sens}${u ? ` (${u})` : ""}`).join("\n") });
		else if (it.type === "fiche") {
			[...sections(it.contenu), ...sections(it.detail)].forEach((s, i) => ajoute(`${it.id}.s${i}`, "Le cours", { titre: s.titre, corps: s.corps }));
			(it.equations || []).forEach((e, i) => ajoute(`${it.id}.e${i}`, "Équation", { titre: e.nom, formule: e.formule, corps: e.phenomene, plus: [(e.lettres || []).map(([s, sens, u]) => `- ${s} : ${sens}${u && u !== "—" ? ` (${u})` : ""}`).join("\n"), e.exemple ? `### Exemple\n${e.exemple}` : ""].filter(Boolean).join("\n") }));
		}
	}
	return out;
}
if (typeof module !== "undefined") module.exports = { cartesDeChapitre, direFormule, aDire, empreinte };

// ---------- Écran ----------
const FL = { file: [], revenir: [], recents: [], n: 0, cartes: null, sons: {}, joue: null, obs: null, minuteur: null };

// Semestre en cours, entreprise ; l'anticipation tant que le semestre en cours n'a pas encore de cours
function paquetFlash() {
	const cours = chapitresDe(semestreActuel()).filter((c) => !c.partiel);
	const sources = { cours, entreprise: chapitresDe("entreprise"), anticipation: cours.length ? [] : chapitresDe("anticipation") };
	const inutiles = new Set((S.data.revision?.signalements || []).filter((x) => x.raison === "inutile" && x.statut !== "garde").map((x) => x.cle));
	const m = new Map();
	for (const [src, chs] of Object.entries(sources)) for (const ch of chs) for (const c of cartesDeChapitre(ch, lireLatex)) if (!inutiles.has(c.k)) m.set(c.k, { ...c, src });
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
// La carte suivante : surtout du neuf, les « pas compris » reviennent vite, une ancienne de temps en temps
function suivante() {
	const etat = etatFlash(), ok = (k) => FL.cartes.has(k) && etat[k]?.e !== "c" && !FL.recents.includes(k);
	let k = null;
	FL.n++;
	// une carte « pas comprise » revient même si elle vient de passer
	const i = FL.revenir.findIndex((r) => r.a <= FL.n && FL.cartes.has(r.k) && etat[r.k]?.e === "r");
	if (i >= 0) k = FL.revenir.splice(i, 1)[0].k;
	if (!k) {
		const libres = [...FL.cartes.keys()].filter(ok), neuves = libres.filter((x) => !etat[x]);
		const anciennes = (e) => libres.filter((x) => etat[x]?.e === e).sort((a, b) => etat[a].d.localeCompare(etat[b].d));
		const hasard = (l) => l[Math.floor(Math.random() * l.length)];
		if (FL.n % 6 === 0) k = anciennes("r")[0];
		else if (FL.n % 11 === 0) k = hasard(anciennes("v").slice(0, 20));
		if (!k && neuves.length) { const src = hasard([...new Set(neuves.map((x) => FL.cartes.get(x).src))]); k = hasard(neuves.filter((x) => FL.cartes.get(x).src === src)); }
		if (!k) k = anciennes("r")[0] || hasard(anciennes("v").slice(0, 10));
	}
	if (!k) { FL.recents = []; return null; }
	FL.recents = [...FL.recents, k].slice(-Math.min(25, Math.floor(FL.cartes.size / 2)));
	return FL.cartes.get(k);
}
function carteHtml(c) {
	const deja = (S.data.revision.signalements || []).some((x) => x.cle === c.k && x.statut === "en_attente");
	return `<article class="fc r-carte" data-fc="${h(c.k)}">
		<div class="r-tete"><div class="r-type" style="--c:var(--accent)">${h(c.type)} · ${h(c.ue)}</div>${deja ? '<span class="r-signale">✓ Signalé</span>' : `<button type="button" class="r-signaler" data-r-signaler="${h(c.k)}" data-apercu="${h(c.titre)}" aria-label="Signaler un problème sur cette carte">?</button>`}</div>
		<div class="fc-corps"><h3>${inline(h(c.titre))}</h3>${c.formule ? `<div class="r-formule">$$${h(c.formule)}$$</div>` : ""}<div class="r-md">${md(c.corps)}</div>
			${c.plus ? `<details class="r-detail"><summary>En savoir plus</summary><div class="r-md">${md(c.plus)}</div></details>` : ""}
			<div class="petit">${h(c.chapitre)}</div></div>
		<div class="fc-bas">${FL.sons[c.son] ? '<button type="button" class="bouton" data-fc-son aria-label="Écouter la carte">🔊</button>' : ""}<button type="button" class="bouton" data-fc-note="r">Pas compris</button><button type="button" class="bouton plein" data-fc-note="c">✓ Compris</button></div>
	</article>`;
}
function ajouterCartes(nb) {
	const fil = $("#fc-fil");
	for (let i = 0; i < nb; i++) {
		const c = suivante();
		if (!c) { if (!fil.querySelector(".fc-fin")) fil.insertAdjacentHTML("beforeend", '<article class="fc fc-fin"><div class="fc-corps"><h3>Tu as tout vu 🎉</h3><p>Toutes les cartes sont comprises ou viennent de passer. Reviens plus tard.</p></div></article>'); return; }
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
	const compris = [...cartes.keys()].filter((k) => etatFlash()[k]?.e === "c").length;
	return `<div class="fc-haut"><span class="petit">${compris} comprises sur ${cartes.size}</span><button type="button" class="bouton petit-b ${voix ? "plein" : ""}" data-fc-voix>${voix ? "🔊 Voix activée" : "🔈 Voix coupée"}</button></div><div id="fc-fil" class="fc-fil"></div>`;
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
	const nav = $("#onglets").offsetHeight;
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
}
if (typeof document !== "undefined") document.addEventListener("click", (e) => {
	const b = e.target.closest("[data-fc-voix],[data-fc-son],[data-fc-note]");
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
		const k = carte.dataset.fc, etat = b.dataset.fcNote;
		noterFlash(k, etat);
		if (etat === "r") FL.revenir.push({ k, a: FL.n + 5 });
		carte.querySelector(".fc-bas").innerHTML = `<span class="r-signale">${etat === "c" ? "✓ Compris, tu ne la reverras plus" : "Elle reviendra bientôt"}</span>`;
		setTimeout(() => carte.nextElementSibling?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 250);
	}
});
