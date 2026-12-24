"use strict";
// Carte « écris la formule » : clavier mathématique à boutons ou saisie en LaTeX, puis correction.
// Sert aux éléments « formule » et, en mode écriture, aux équations des fiches.

const FORMULES = {}; // clé → { row, path, i, mode, tex, clavier, maj }
// Chaque clavier a un nombre de colonnes fixe : les lignes restent alignées sur toutes les largeurs
const CLAVIERS = {
	base: ["7", "8", "9", "(", ")", "4", "5", "6", "\\cdot", "=", "1", "2", "3", "+", "-", "0", ",", "x", "y", "t"],
	lettres: "abcdefghijklmnopqrstuvwxyz".split(""),
	grec: ["\\alpha", "\\beta", "\\gamma", "\\delta", "\\varepsilon", "\\zeta", "\\eta", "\\theta", "\\lambda", "\\mu", "\\nu", "\\xi", "\\pi", "\\rho", "\\sigma", "\\tau", "\\varphi", "\\psi", "\\omega", "\\Delta", "\\Omega"],
	fonctions: ["\\sin", "\\cos", "\\tan", "\\ln", "\\exp", "e", "|", "d", "\\partial", "\\nabla", "\\int", "\\sum"],
};
const COLONNES = { base: 5, lettres: 7, grec: 7, fonctions: 4 };
const TOUCHES_TEX = [["\\", "\\"], ["{", "{"], ["}", "}"], ["^", "^"], ["_", "_"], ["\\frac{}{}", "frac"], ["\\sqrt{}", "sqrt"], ["\\dot{}", "dot"], ["\\partial ", "partial"], ["\\omega ", "omega"]];
const NOMS_CLAVIERS = [["base", "123"], ["lettres", "abc"], ["grec", "αβγ"], ["fonctions", "f ∂"]];
const STRUCTURES = [["frac", '<span class="m-frac"><span>▢</span><span>▢</span></span>', "Fraction"], ["sqrt", "√▢", "Racine carrée"], ["carre", "▢²", "Carré"], ["pow", "▢ⁿ", "Puissance"], ["sub", "▢ₙ", "Indice"], ["dot", "▢̇", "Dérivée première"], ["ddot", "▢̈", "Dérivée seconde"]];

// Ce qu'il faut écrire pour un élément : { avant, reponse } ou null
function cibleDe(it) {
	if (it.type === "equation") return cibleEquation(it.formule);
	try { complet(cotes(lireLatex(it.reponse)).droite); return { avant: it.avant || "", reponse: it.reponse }; } catch { return null; }
}

const etatFormule = (k, it) => (FORMULES[k] ||= { row: [], path: [], i: 0, mode: it.mode === "latex" ? "latex" : store.get("ae.formuleMode", "clavier"), tex: "", clavier: "base", maj: false, essais: 0 });

function zoneFormule(ch, it) {
	const k = cle(ch.id, it.id), cible = cibleDe(it);
	if (!cible) return "";
	delete FORMULES[k]; // nouvelle carte, feuille blanche
	etatFormule(k, it);
	return `<div class="f-zone" id="f-${h(k)}" data-f="${h(k)}">${dessinZone(k, it, cible)}</div>`;
}

// Touches propres à la question : les grandeurs de la réponse attendue
const grandeursDe = (cible) => grandeurs(lireLatex(cible.reponse));

// En LaTeX : les commandes de la réponse qui ne sont pas déjà sur les boutons fixes
function propresTex(cible) {
	const fixes = TOUCHES_TEX.map(([v]) => v.replace(/[{} ]/g, ""));
	const cmds = [...new Set(cible.reponse.match(/\\[A-Za-z]+/g) || [])].filter((c) => !fixes.includes(c)).sort();
	if (!cmds.length) return "";
	const boutons = cmds.map((c) => `<button type="button" class="f-t" data-fa="tex" data-v="${h(/^\\(ddot|vec|mathrm)$/.test(c) ? c + "{}" : c + " ")}">${h(c)}</button>`).join("");
	return `<div class="f-propres"><span class="petit">Pour cette formule</span>${boutons}</div>`;
}

function dessinZone(k, it, cible) {
	const e = etatFormule(k, it);
	const avant = cible.avant ? `<span class="f-avant">${dessiner(lireLatex(cible.avant), null)}</span>` : "";
	const bouton = (a, v, html, titre) => `<button type="button" class="f-t" data-fa="${a}" data-v="${h(v)}" ${titre ? `title="${h(titre)}" aria-label="${h(titre)}"` : ""}>${html}</button>`;
	const modes = it.mode === "latex" ? "" : `<div class="segments f-modes">${[["clavier", "Clavier maths"], ["latex", "LaTeX"]].map(([m, l]) => `<button type="button" data-fa="mode" data-v="${m}" class="${e.mode === m ? "actif" : ""}">${l}</button>`).join("")}</div>`;
	let saisie;
	if (e.mode === "latex") {
		let apercu = '<span class="petit">L\'aperçu apparaît ici.</span>';
		if (e.tex.trim()) { try { apercu = dessiner(lireLatex(e.tex), null); } catch (err) { apercu = `<span class="petit">${h(err.message)}</span>`; } }
		saisie = `<div class="f-ecran">${avant}<span class="f-apercu">${apercu}</span></div>
			<textarea class="r-texte f-tex" rows="2" data-f-tex="${h(k)}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="\\frac{F}{S}">${h(e.tex)}</textarea>
			<div class="f-clavier">${propresTex(cible)}<div class="f-grille" style="--col:5">${TOUCHES_TEX.map(([v, l]) => bouton("tex", v, h(l))).join("")}</div></div>`;
	} else {
		const touches = CLAVIERS[e.clavier].map((v) => { const w = e.clavier === "lettres" && e.maj ? v.toUpperCase() : v; return bouton("sym", w, h(afficheSym(w))); }).join("")
			+ (e.clavier === "lettres" ? `<button type="button" class="f-t f-maj ${e.maj ? "actif" : ""}" data-fa="maj" aria-label="Majuscules">⇧</button>` : "");
		saisie = `<div class="f-ecran f-edit" tabindex="0" data-f-ecran="${h(k)}" aria-label="Ta formule">${avant}${dessiner(e.row, e)}</div>
			<div class="f-clavier">
				<div class="f-propres"><span class="petit">Pour cette formule</span>${grandeursDe(cible).map((bloc, n) => bouton("bloc", n, dessiner(bloc, null), ecrireLatex(bloc))).join("")}</div>
				<div class="f-grille f-outils" style="--col:4">${bouton("bouger", "-1", "←", "Reculer")}${bouton("bouger", "1", "→", "Avancer")}${bouton("effacer", "", "⌫", "Effacer")}${bouton("vider", "", "Vider")}</div>
				<div class="f-grille f-struct" style="--col:7">${STRUCTURES.map(([v, html, t]) => bouton("struct", v, html, t)).join("")}</div>
				<div class="f-onglets">${NOMS_CLAVIERS.map(([c, l]) => `<button type="button" data-fa="clavier" data-v="${c}" class="${e.clavier === c ? "actif" : ""}">${l}</button>`).join("")}</div>
				<div class="f-grille f-touches" style="--col:${COLONNES[e.clavier]}">${touches}</div>
			</div>`;
	}
	return `${modes}${saisie}
		<div class="r-actions"><button type="button" class="bouton plein" data-fa="valider">✓ Vérifier</button><button type="button" class="bouton petit-b" data-fa="reponse">Voir la réponse</button></div>
		<div class="f-retour">${e.retour || ""}</div>`;
}

function majZone(k, focus) {
	const x = item(k), zone = document.getElementById(`f-${k}`);
	if (!x?.it || !zone) return;
	zone.innerHTML = dessinZone(k, x.it, cibleDe(x.it));
	formules(zone.querySelector(".f-retour"));
	if (focus) zone.querySelector(focus)?.focus({ preventScroll: true });
}

function validerFormule(k, montrer) {
	const x = item(k); if (!x?.it) return;
	const e = etatFormule(k, x.it), cible = cibleDe(x.it);
	const solution = `<div class="f-solution">$$${h((cible.avant ? cible.avant + " " : "") + cible.reponse)}$$<div class="petit">En LaTeX : <code class="ic">${h(cible.reponse)}</code></div></div>`;
	if (montrer) {
		e.retour = `<div class="r-msg ko">La réponse :</div>${solution}`;
		if (!R.notes[k]) { R.notes[k] = 1; repondu(k, 0); }
		return majZone(k);
	}
	try {
		const row = e.mode === "latex" ? lireLatex(e.tex) : e.row;
		if (!row.length) throw new Error("Écris d'abord ta formule.");
		if (memeFormule(row, lireLatex(cible.reponse))) {
			e.retour = `<div class="r-msg ok">✓ Juste !</div>${solution}${x.it.explication ? `<div class="r-md">${md(x.it.explication)}</div>` : ""}`;
			if (!R.notes[k]) { R.notes[k] = 1; repondu(k, e.essais ? 1 : 2); }
		} else {
			e.essais++;
			e.retour = `<div class="r-msg ko">✗ Pas encore. Vérifie les signes, les puissances et ce qui est au dénominateur.</div>`;
			if (!R.notes[k]) { R.notes[k] = 1; repondu(k, 0); }
		}
	} catch (err) { e.retour = `<div class="r-msg ko">${h(err.message)}</div>`; }
	majZone(k);
}

function actionFormule(k, a, v) {
	const x = item(k); if (!x?.it) return;
	const e = etatFormule(k, x.it);
	let focus = ".f-edit";
	if (a === "sym") inserer(e, { t: "s", v });
	else if (a === "bloc") insererBloc(e, grandeursDe(cibleDe(x.it))[Number(v)]);
	else if (a === "struct") {
		if (v === "carre") { inserer(e, { t: "pow", c: [[{ t: "s", v: "2" }]] }); bouger(e, 1); }
		else inserer(e, { t: v, c: v === "frac" ? [[], []] : [[]] });
	} else if (a === "bouger") bouger(e, Number(v));
	else if (a === "effacer") effacer(e);
	else if (a === "vider") { e.row = []; e.path = []; e.i = 0; e.retour = ""; }
	else if (a === "clavier") e.clavier = v;
	else if (a === "maj") e.maj = !e.maj;
	else if (a === "mode") {
		if (v === "latex" && e.row.length) e.tex = ecrireLatex(e.row);
		if (v === "clavier" && e.tex.trim()) { try { e.row = lireLatex(e.tex); e.path = []; e.i = e.row.length; } catch {} }
		e.mode = v; store.set("ae.formuleMode", v); focus = "";
	} else if (a === "tex") {
		const ta = document.querySelector(`[data-f-tex="${CSS.escape(k)}"]`);
		const debut = ta.selectionStart, fin = ta.selectionEnd;
		ta.setRangeText(v, debut, fin, "end");
		const trou = v.indexOf("{}");
		if (trou >= 0) ta.setSelectionRange(debut + trou + 1, debut + trou + 1);
		e.tex = ta.value;
		const p = [ta.selectionStart, ta.selectionEnd];
		majZone(k, ".f-tex");
		document.querySelector(`[data-f-tex="${CSS.escape(k)}"]`).setSelectionRange(...p);
		return;
	} else if (a === "valider") return validerFormule(k);
	else if (a === "reponse") return validerFormule(k, true);
	majZone(k, focus);
}

document.addEventListener("click", (ev) => {
	const zone = ev.target.closest(".f-zone");
	if (!zone) return;
	const k = zone.dataset.f;
	const b = ev.target.closest("[data-fa]");
	if (b) { ev.preventDefault(); actionFormule(k, b.dataset.fa, b.dataset.v); return; }
	// toucher la formule : le curseur se place à l'endroit touché
	if (!ev.target.closest(".f-edit")) return;
	const x = item(k); if (!x?.it) return;
	const e = etatFormule(k, x.it);
	const s = ev.target.closest(".m-s[data-m-pos]"), l = ev.target.closest("[data-m-ligne]");
	const chemin = (t) => (t ? t.split(".").map(Number) : []);
	if (s && (!l || l.contains(s))) {
		const [p, i] = s.dataset.mPos.split(":"), r = s.getBoundingClientRect();
		e.path = chemin(p); e.i = Number(i) - (ev.clientX < r.left + r.width / 2 ? 1 : 0);
	} else if (l) { e.path = chemin(l.dataset.mLigne); e.i = ligneDe(e).length; }
	else { e.path = []; e.i = e.row.length; }
	majZone(k, ".f-edit");
});
// Clavier physique (iPad avec clavier, ordinateur)
document.addEventListener("keydown", (ev) => {
	const ecran = ev.target.closest?.(".f-edit");
	if (!ecran || ev.metaKey || ev.ctrlKey) return;
	const k = ecran.dataset.fEcran, t = ev.key;
	let a = null;
	if (/^[A-Za-z0-9+\-=()|.,']$/.test(t)) a = ["sym", t];
	else if (t === "*") a = ["sym", "\\cdot"];
	else if (t === "/") a = ["struct", "frac"];
	else if (t === "^" || t === "Dead") a = ["struct", "pow"];
	else if (t === "_") a = ["struct", "sub"];
	else if (t === "ArrowLeft") a = ["bouger", -1];
	else if (t === "ArrowRight") a = ["bouger", 1];
	else if (t === "Backspace") a = ["effacer"];
	else if (t === "Enter") a = ["valider"];
	if (a) { ev.preventDefault(); actionFormule(k, ...a); }
});
document.addEventListener("input", (ev) => {
	const k = ev.target.dataset?.fTex;
	if (!k) return;
	const x = item(k); if (!x?.it) return;
	etatFormule(k, x.it).tex = ev.target.value;
	const apercu = document.getElementById(`f-${k}`).querySelector(".f-apercu");
	try { apercu.innerHTML = ev.target.value.trim() ? dessiner(lireLatex(ev.target.value), null) : ""; }
	catch (err) { apercu.innerHTML = `<span class="petit">${h(err.message)}</span>`; }
});
