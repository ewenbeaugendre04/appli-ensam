// node tests/maths.test.js : correction des formules et édition
const assert = require("assert");
const M = require("../app/maths.js");
const meme = (a, b) => M.memeFormule(M.lireLatex(a), M.lireLatex(b));
assert(meme("\\sqrt{\\frac{k}{m}}", "\\sqrt{k/m}"));
assert(!meme("\\sqrt{\\frac{m}{k}}", "\\sqrt{k/m}"));
assert(meme("kx+c\\frac{dx}{dt}+m\\frac{d^2x}{dt^2}=0", "m\\ddot{x}+c\\dot{x}+kx=0"));
assert(!meme("m\\ddot{x}+kx=0", "m\\ddot{x}+c\\dot{x}+kx=0"));
assert(meme("Ae^{-t\\zeta\\omega_0}\\cos\\omega_d t", "A e^{-\\zeta\\omega_0 t}\\cos(\\omega_d t)"));
const ed = { row: [], path: [], i: 0 };
M.inserer(ed, { t: "frac", c: [[], []] }); M.inserer(ed, { t: "s", v: "F" }); M.bouger(ed, 1); M.inserer(ed, { t: "s", v: "S" });
assert.strictEqual(M.ecrireLatex(ed.row), "\\frac{F}{S}");
console.log("maths : ok");
assert.deepStrictEqual(M.grandeurs(M.lireLatex("\\frac{u'v-uv'}{v^2}")).map(M.ecrireLatex), ["u", "u'", "v", "v'"]);
assert.deepStrictEqual(M.grandeurs(M.lireLatex("x_0+v_0 t")).map(M.ecrireLatex), ["t", "v_{0}", "x_{0}"]);
