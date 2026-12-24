"use strict";
// Écrire des formules : lecture d'un sous-ensemble de LaTeX, correction par essais numériques
// (deux écritures différentes d'une même expression sont acceptées) et éditeur à boutons.
// Une formule est une « ligne » : tableau de nœuds { t: "s", v } ou { t: "frac"|"sqrt"|"pow"|"sub"|"dot"|"ddot", c: [lignes] }.

const GRECQUES = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", varepsilon: "ε", epsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", varphi: "φ", psi: "ψ", omega: "ω", Delta: "Δ", Omega: "Ω", Sigma: "Σ", Phi: "Φ", Lambda: "Λ", Gamma: "Γ" };
const SIGNES = { det: "det", partial: "∂", nabla: "∇", cdot: "·", times: "×", int: "∫", sum: "∑", infty: "∞" };
const FONCTIONS = ["sin", "cos", "tan", "ln", "log", "exp", "sinh", "cosh", "arctan"];

// ---------- LaTeX → ligne ----------
function lireLatex(tex) {
	const jetons = String(tex).match(/\\[A-Za-z]+|\\.|[^\s]/g) || [];
	let i = 0;
	const sym = (v) => ({ t: "s", v });
	function groupe() {
		if (jetons[i] === "{") { i++; const l = ligne("}"); return l; }
		if (i >= jetons.length) throw new Error("Il manque un élément à la fin de la formule.");
		return un([]);
	}
	// lit un élément et l'ajoute à la ligne
	function un(out) {
		const j = jetons[i++];
		if (j === "{") { out.push(...ligne("}")); return out; }
		if (j === "^" || j === "_") { out.push({ t: j === "^" ? "pow" : "sub", c: [groupe()] }); return out; }
		if (j[0] !== "\\") {
			if (j === "}") throw new Error("Une accolade } est en trop.");
			if (!/^[A-Za-z0-9+\-=()[\]|.,*/'!]$/.test(j)) throw new Error(`Caractère non reconnu : ${j}`);
			out.push(sym(j === "[" ? "(" : j === "]" ? ")" : j === "*" ? "\\cdot" : j));
			return out;
		}
		const nom = j.slice(1);
		if (["left", "right", ",", ";", ":", "!", " ", "quad", "qquad", "displaystyle"].includes(nom)) return out;
		if (["frac", "dfrac", "tfrac"].includes(nom)) out.push({ t: "frac", c: [groupe(), groupe()] });
		else if (nom === "sqrt") {
			if (jetons[i] === "[") throw new Error("Racine n-ième non gérée : utilise une puissance 1/n.");
			out.push({ t: "sqrt", c: [groupe()] });
		} else if (nom === "dot" || nom === "ddot") out.push({ t: nom, c: [groupe()] });
		else if (["vec", "underline", "boldsymbol", "mathbf", "overline"].includes(nom)) out.push(...groupe());
		else if (nom === "mathrm" || nom === "text" || nom === "operatorname") out.push(sym(groupe().map((n) => n.v || "").join("")));
		else if (nom in GRECQUES) out.push(sym("\\" + (nom === "epsilon" ? "varepsilon" : nom === "phi" ? "varphi" : nom)));
		else if (nom in SIGNES) out.push(sym("\\" + nom));
		else if (FONCTIONS.includes(nom)) out.push(sym("\\" + nom));
		else throw new Error(`Commande non reconnue : ${j}`);
		return out;
	}
	function ligne(fin) {
		const out = [];
		while (i < jetons.length) {
			if (jetons[i] === fin) { i++; return out; }
			un(out);
		}
		if (fin) throw new Error("Il manque une accolade }.");
		return out;
	}
	return ligne();
}

// ---------- ligne → LaTeX ----------
function ecrireLatex(row) {
	return row.map((n) => {
		if (n.t === "s") return n.v.startsWith("\\") ? n.v + " " : n.v;
		const c = n.c.map(ecrireLatex);
		if (n.t === "frac") return `\\frac{${c[0]}}{${c[1]}}`;
		if (n.t === "pow") return `^{${c[0]}}`;
		if (n.t === "sub") return `_{${c[0]}}`;
		return `\\${n.t}{${c[0]}}`;
	}).join("").trim();
}

// ---------- ligne → fonction numérique ----------
const estSym = (n, v) => n && n.t === "s" && n.v === v;
function arbre(row) {
	let i = 0;
	const fin = () => i >= row.length;
	const erreur = (m) => { throw new Error(m); };
	const operateur = (n) => n && n.t === "s" && ["+", "-", "=", ")", "\\cdot", "\\times", "/"].includes(n.v);
	function somme() {
		let a = produit();
		while (estSym(row[i], "+") || estSym(row[i], "-")) {
			const op = row[i++].v, b = produit(), g = a;
			a = op === "+" ? (e) => g(e) + b(e) : (e) => g(e) - b(e);
		}
		return a;
	}
	function produit() {
		let a = signe();
		while (!fin()) {
			const n = row[i];
			if (estSym(n, "+") || estSym(n, "-") || estSym(n, "=") || estSym(n, ")")) break;
			if (estSym(n, "|") && barreOuverte) break;
			const g = a;
			if (estSym(n, "/")) { i++; const b = signe(); a = (e) => g(e) / b(e); continue; }
			if (estSym(n, "\\cdot") || estSym(n, "\\times")) i++;
			const b = signe();
			a = (e) => g(e) * b(e);
		}
		return a;
	}
	function signe() {
		if (estSym(row[i], "-")) { i++; const a = signe(); return (e) => -a(e); }
		if (estSym(row[i], "+")) { i++; return signe(); }
		return puissance();
	}
	function puissance() {
		const a = base();
		return exposant(a);
	}
	function exposant(a) {
		while (row[i] && row[i].t === "pow") {
			const x = complet(row[i++].c[0]), g = a;
			a = (e) => Math.pow(g(e), x(e));
		}
		return a;
	}
	let barreOuverte = 0;
	function base() {
		const n = row[i];
		if (!n) erreur("Il manque quelque chose (case vide ou opérateur sans suite).");
		if (n.t === "frac") { i++; return fraction(n); }
		if (n.t === "sqrt") { i++; const a = complet(n.c[0]); return (e) => Math.sqrt(a(e)); }
		if (n.t === "dot" || n.t === "ddot") { i++; return variable(nomDe(n.c[0]) + (n.t === "dot" ? "'1" : "'2") + indices()); }
		if (n.t !== "s") erreur("Un exposant ou un indice n'est attaché à rien.");
		i++;
		if (/^[0-9.,]$/.test(n.v)) {
			let s = n.v;
			while (row[i] && row[i].t === "s" && /^[0-9.,]$/.test(row[i].v)) s += row[i++].v;
			const v = Number(s.replace(",", "."));
			if (!Number.isFinite(v)) erreur(`Nombre illisible : ${s}`);
			return () => v;
		}
		if (n.v === "(") {
			const sauve = barreOuverte; barreOuverte = 0;
			const a = somme();
			if (!estSym(row[i], ")")) erreur("Il manque une parenthèse fermante.");
			i++; barreOuverte = sauve;
			return a;
		}
		if (n.v === "|") {
			barreOuverte++;
			const a = somme();
			if (!estSym(row[i], "|")) erreur("Il manque une barre de valeur absolue.");
			i++; barreOuverte--;
			return (e) => Math.abs(a(e));
		}
		const f = n.v.slice(1);
		if (FONCTIONS.includes(f)) {
			let p = null;
			if (row[i] && row[i].t === "pow") p = complet(row[i++].c[0]);
			const arg = argument(), F = Math[f === "ln" ? "log" : f === "log" ? "log10" : f === "arctan" ? "atan" : f];
			return p ? (e) => Math.pow(F(arg(e)), p(e)) : (e) => F(arg(e));
		}
		if (n.v === "\\pi") return () => Math.PI;
		if (n.v === "e" && row[i] && row[i].t === "pow") { const x = complet(row[i++].c[0]); return (e) => Math.exp(x(e)); }
		if (/^[+=)/']$/.test(n.v)) erreur(`Signe mal placé : ${n.v}`);
		let nom = n.v;
		if (nom === "\\Delta" && row[i] && row[i].t === "s" && !operateur(row[i])) nom += row[i++].v;
		if (nom === "\\int" || nom === "\\sum") {
			while (row[i] && (row[i].t === "sub" || row[i].t === "pow")) { nom += row[i].t + ecrireLatex(row[i].c[0]); i++; }
			return variable(nom);
		}
		while (estSym(row[i], "'")) { nom += "'1"; i++; }
		return variable(nom + indices());
	}
	const variable = (nom) => (e) => e(nom);
	function indices() {
		let s = "";
		while (row[i] && row[i].t === "sub") s += "_" + ecrireLatex(row[i++].c[0]).replace(/\s/g, "");
		return s;
	}
	// argument d'une fonction sans parenthèses : sin ω t → sin(ωt)
	function argument() {
		if (estSym(row[i], "(")) return base();
		let a = puissance();
		while (!fin() && !operateur(row[i]) && !(row[i].t === "s" && FONCTIONS.includes(row[i].v.slice(1))) && !estSym(row[i], "|")) {
			const b = puissance(), g = a;
			a = (e) => g(e) * b(e);
		}
		return a;
	}
	function fraction(n) {
		const [num, den] = n.c;
		const diff = (r) => r[0] && r[0].t === "s" && (r[0].v === "d" || r[0].v === "\\partial") && r.length > 1;
		if (diff(num) && diff(den)) {
			// dérivée : traitée comme une grandeur à part ; dx/dt et ẋ désignent la même chose
			const t = den.filter((x) => x.t !== "pow");
			if (estSym(num[0], "d") && t.length === 2 && estSym(t[1], "t")) {
				const ordre = num[1].t === "pow" ? Number(ecrireLatex(num[1].c[0])) : 1;
				return variable(nomDe(num.slice(num[1].t === "pow" ? 2 : 1)) + "'" + ordre);
			}
			return variable("D:" + ecrireLatex(num).replace(/\s/g, "") + "/" + ecrireLatex(den).replace(/\s/g, ""));
		}
		const a = complet(num), b = complet(den);
		return (e) => a(e) / b(e);
	}
	const nomDe = (r) => ecrireLatex(r).replace(/\s/g, "").replace(/_\{([^}]*)\}/g, "_$1");
	const tout = somme();
	if (!fin()) erreur(estSym(row[i], ")") ? "Une parenthèse fermante est en trop." : "La formule n'est pas lisible à cet endroit.");
	return tout;
}
function complet(row) {
	if (!row.length) throw new Error("Une case est restée vide.");
	return arbre(row);
}

// Sépare une équation : { gauche, droite } (gauche = null s'il n'y a pas de « = »)
function cotes(row) {
	const k = row.findIndex((n) => estSym(n, "="));
	if (k < 0) return { gauche: null, droite: row };
	if (row.slice(k + 1).some((n) => estSym(n, "="))) throw new Error("Une seule égalité à la fois.");
	return { gauche: row.slice(0, k), droite: row.slice(k + 1) };
}

// Les deux écritures donnent-elles les mêmes valeurs ? On tire des valeurs au hasard pour chaque grandeur.
function memeFormule(eleve, attendu) {
	const a = cotes(eleve), b = cotes(attendu);
	const f = (c) => { if (c.gauche === null) return complet(c.droite); const g = complet(c.gauche), d = complet(c.droite); return (e) => g(e) - d(e); };
	let fa, fb, signes = [1];
	if (b.gauche === null) {
		fb = f(b); fa = complet(a.droite); // « x = … » accepté quand on n'attend que le membre de droite
	} else {
		if (a.gauche === null) throw new Error("On attend une équation : écris aussi le signe =.");
		fa = f(a); fb = f(b); signes = [1, -1];
	}
	return signes.some((signe) => {
		let bons = 0, essais = 0;
		let graine = 7;
		const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
		while (essais++ < 40 && bons < 6) {
			const vals = new Map(), petit = essais % 2 === 0;
			const env = (nom) => { if (!vals.has(nom)) vals.set(nom, petit ? 0.1 + 0.8 * hasard() : 1.1 + 1.6 * hasard()); return vals.get(nom); };
			const y = fb(env), x = fa(env) * signe;
			if (!Number.isFinite(y)) continue;
			if (!Number.isFinite(x) || Math.abs(x - y) > 1e-8 * Math.max(1, Math.abs(y))) return false;
			bons++;
		}
		return bons >= 3;
	});
}

// Ce qu'on demande d'écrire pour une équation de cours : null si elle n'est pas gérée par l'éditeur
function cibleEquation(formule) {
	try {
		const row = lireLatex(formule), c = cotes(row);
		if (c.gauche === null) return null;
		const simple = c.gauche.filter((n) => n.t === "s").length <= 2 && c.gauche.every((n) => n.t !== "frac" && n.t !== "sqrt");
		if (simple) { complet(c.droite); return { avant: ecrireLatex(c.gauche) + " =", reponse: ecrireLatex(c.droite) }; }
		complet(c.gauche); complet(c.droite);
		return { avant: "", reponse: ecrireLatex(row) };
	} catch { return null; }
}

// Les éléments propres à une formule (u, u′, v_0, ẋ, ω, cos, tr, ∫…), à proposer en touches toutes prêtes.
// Triés par nom, pour que l'ordre ne souffle pas la réponse.
function grandeurs(row, vues = new Map()) {
	for (let i = 0; i < row.length; i++) {
		const n = row[i];
		// fonctions, opérateurs rares et noms écrits en toutes lettres
		if (n.t === "s" && (FONCTIONS.includes(n.v.slice(1)) || ["\\nabla", "\\int", "\\sum"].includes(n.v) || /^[A-Za-z]{2,}$/.test(n.v))) { vues.set(ecrireLatex([n]), [n]); continue; }
		const lettre = n.t === "s" && (/^[A-Za-z]$/.test(n.v) || n.v.slice(1) in GRECQUES || n.v === "\\partial");
		if (lettre) {
			const bloc = [n];
			if (n.v === "\\Delta" && row[i + 1]?.t === "s" && /^[A-Za-z]$/.test(row[i + 1].v)) bloc.push(row[++i]);
			while (row[i + 1] && (row[i + 1].t === "sub" || (row[i + 1].t === "s" && row[i + 1].v === "'"))) bloc.push(row[++i]);
			vues.set(ecrireLatex(bloc), bloc);
		} else if (n.t === "dot" || n.t === "ddot") vues.set(ecrireLatex([n]), [n]);
		else if (n.c) n.c.forEach((c) => grandeurs(c, vues));
	}
	return [...vues.keys()].sort((a, b) => a.replace(/\\/g, "").localeCompare(b.replace(/\\/g, ""), "fr")).map((k) => vues.get(k));
}
// Insère un bloc tout fait et place le curseur après lui
function insererBloc(ed, bloc) {
	const copie = JSON.parse(JSON.stringify(bloc));
	ligneDe(ed).splice(ed.i, 0, ...copie);
	ed.i += copie.length;
}

// ---------- Affichage (sans dépendre de KaTeX) ----------
const echappe = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const afficheSym = (v) => (v.startsWith("\\") ? GRECQUES[v.slice(1)] || SIGNES[v.slice(1)] || v.slice(1) : v === "-" ? "−" : v);
// ed = null : lecture seule ; sinon { path, i } place le curseur et rend les cases touchables
function dessiner(row, ed, path = []) {
	const ici = ed && ed.path.join() === path.join();
	const curseur = '<i class="m-cur"></i>';
	let out = "";
	row.forEach((n, k) => {
		if (ici && ed.i === k) out += curseur;
		const pos = ed ? ` data-m-pos="${path.join(".")}:${k + 1}"` : "";
		if (n.t === "s") {
			const cls = afficheSym(n.v).length > 1 ? "m-fn" : /^[A-Za-z]$/.test(n.v) || n.v.slice(1) in GRECQUES ? "m-v" : /^[+\-=]$|^\\(cdot|times)$/.test(n.v) ? "m-op" : "";
			out += `<span class="m-s ${cls}"${pos}>${echappe(afficheSym(n.v))}</span>`;
			return;
		}
		const c = (j) => dessiner(n.c[j], ed, [...path, k, j]);
		if (n.t === "frac") out += `<span class="m-frac"${pos}><span>${c(0)}</span><span>${c(1)}</span></span>`;
		else if (n.t === "sqrt") out += `<span class="m-sqrt"${pos}><b>√</b><span>${c(0)}</span></span>`;
		else if (n.t === "pow") out += `<sup class="m-pow"${pos}>${c(0)}</sup>`;
		else if (n.t === "sub") out += `<sub class="m-sub"${pos}>${c(0)}</sub>`;
		else out += `<span class="m-acc"${pos}><b>${n.t === "dot" ? "˙" : "¨"}</b>${c(0)}</span>`;
	});
	if (ici && ed.i >= row.length) out += curseur;
	const vide = !row.length && path.length ? " m-vide" : "";
	return `<span class="m-ligne${vide}"${ed ? ` data-m-ligne="${path.join(".")}"` : ""}>${out}</span>`;
}

// ---------- Édition ----------
const ligneDe = (ed) => ed.path.reduce((l, _, k) => (k % 2 ? l[ed.path[k - 1]].c[ed.path[k]] : l), ed.row);
function inserer(ed, noeud) {
	const l = ligneDe(ed);
	l.splice(ed.i, 0, noeud);
	if (noeud.c) { ed.path = [...ed.path, ed.i, 0]; ed.i = noeud.c[0].length; } else ed.i++;
}
// gauche (-1) / droite (+1) : on traverse les cases dans l'ordre de lecture
function bouger(ed, sens) {
	const l = ligneDe(ed), n = l[sens > 0 ? ed.i : ed.i - 1];
	if (n && n.c) {
		const j = sens > 0 ? 0 : n.c.length - 1;
		ed.path = [...ed.path, sens > 0 ? ed.i : ed.i - 1, j];
		ed.i = sens > 0 ? 0 : n.c[j].length;
	} else if (n) ed.i += sens;
	else if (ed.path.length) {
		const j = ed.path.pop(), k = ed.path.pop(), parent = ligneDe(ed)[k], autre = j + sens;
		if (autre >= 0 && autre < parent.c.length) { ed.path.push(k, autre); ed.i = sens > 0 ? 0 : parent.c[autre].length; }
		else ed.i = sens > 0 ? k + 1 : k;
	}
}
function effacer(ed) {
	const l = ligneDe(ed);
	if (ed.i > 0) {
		const n = l[ed.i - 1];
		if (n.c && n.c.some((c) => c.length)) return bouger(ed, -1); // on entre dans la case au lieu de tout perdre
		l.splice(--ed.i, 1);
	} else if (ed.path.length) {
		const chemin = [...ed.path];
		chemin.pop(); const k = chemin.pop();
		const parent = ligneDe({ row: ed.row, path: chemin })[k];
		if (parent.c.every((c) => !c.length)) { ed.path = chemin; ligneDe(ed).splice(k, 1); ed.i = k; }
		else bouger(ed, -1);
	}
}

if (typeof module !== "undefined") module.exports = { lireLatex, ecrireLatex, memeFormule, cibleEquation, complet, cotes, inserer, bouger, effacer, dessiner, grandeurs, insererBloc };
