// node tools/voix.js <dépôt de données> : liste les textes des cartes Flash à enregistrer (JSON)
const fs = require("fs"), path = require("path");
const M = require("../app/maths.js"), F = require("../app/flash.js");
const dir = path.join(process.argv[2], "revision", "chapitres"), sons = new Map();
for (const f of fs.readdirSync(dir)) {
	const ch = JSON.parse(fs.readFileSync(path.join(dir, f)));
	// même choix que dans l'appli : entreprise, anticipation et semestre en cours (pas le semestre 5 archivé)
	if (!ch.entreprise && !ch.anticipation && !ch.semestre) continue;
	for (const c of F.cartesDeChapitre(ch, M.lireLatex)) if (c.son) sons.set(c.son, c.dit);
}
process.stdout.write(JSON.stringify([...sons]));
