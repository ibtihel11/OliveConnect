// =====================================================================
// OliveConnect - Mesure "avec / sans index" (slide D : temps et coût)
//
// Usage (PowerShell) :
//   mongosh "mongodb://localhost:27017" --quiet --file .\perf-index-test.js
//
// Variables d'environnement facultatives :
//   SCALE=0.2   volume réduit (essai rapide) ; 1 = volume complet (défaut)
//   KEEP=1      réutiliser les données déjà générées (ne refait que les mesures)
//
// La base utilisée est "oliveconnect_perf" : la vraie base "oliveconnect" n'est JAMAIS touchée.
// =====================================================================

const SCALE = Number(process.env.SCALE || 1);
const KEEP = !!process.env.KEEP;
const DBNAME = process.env.PERF_DB || "oliveconnect_perf";
if (DBNAME === "oliveconnect") { throw new Error("Refus : la base de test doit être différente de 'oliveconnect'"); }
const perf = db.getSiblingDB(DBNAME);

// ---------- utilitaires ----------
function mulberry32(a) {                       // générateur pseudo-aléatoire reproductible
  return function () {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261201);
const ri = (n) => Math.floor(rnd() * n);
const r1 = (x) => Math.round(x * 10) / 10;
const fmt = (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const fmtMs = (ms) => (ms < 10 ? ms.toFixed(1) : String(Math.round(ms))).replace(".", ",");
const T0 = new Date("2026-10-01T00:00:00Z").getTime();
const DAY = 86400000;
const pick = (arr) => arr[ri(arr.length)];

// ---------- tailles des jeux de données ----------
const SIZES = {
  meteo: 1000000,        // 400 vergers x 2 500 mesures (une toutes les 15 min, ~26 jours)
  recoltes: 200000,
  alertes: 200000,
  notifications: 200000,
  affectations: 100000,
  receptions: 200000,
};
Object.keys(SIZES).forEach((k) => { SIZES[k] = Math.max(2000, Math.round(SIZES[k] * SCALE)); });

// ---------- index à tester (ceux du cadrage / du backend) ----------
const INDEXES = {
  meteo: { vergerId: 1, dateReleve: -1 },
  recoltes: { agriculteurId: 1, statut: 1, dateSouhaitee: -1 },
  alertes: { statut: 1, dateCreation: -1 },
  notifications: { destinataireId: 1, lu: 1 },
  affectations: { ressourceId: 1, dateDebut: 1, dateFin: 1 },
  receptions: { tourneeId: 1 },
};

// ---------- génération des données ----------
function fill(name, total, make, batch) {
  batch = batch || 20000;
  const c = perf.getCollection(name);
  let buf = [];
  for (let i = 0; i < total; i++) {
    buf.push(make(i));
    if (buf.length === batch) { c.insertMany(buf, { ordered: false }); buf = []; }
  }
  if (buf.length) c.insertMany(buf, { ordered: false });
  console.log("  " + name + " : " + fmt(total) + " documents");
}

const STATUTS_RECOLTE = ["EN_ATTENTE", "VALIDEE", "PLANIFIEE", "EN_COURS", "TERMINEE", "TERMINEE", "TERMINEE", "ANNULEE"];
const makeMeteo = (i) => ({
  vergerId: "v" + (i % 400),
  dateReleve: new Date(T0 + Math.floor(i / 400) * 15 * 60000),
  temperature: r1(10 + rnd() * 25), humidite: r1(30 + rnd() * 60), precipitation: rnd() < 0.1 ? r1(rnd() * 8) : 0,
});

function generate() {
  console.log("Génération des données dans la base '" + DBNAME + "' (SCALE=" + SCALE + ")...");
  perf.dropDatabase();
  fill("meteo", SIZES.meteo, makeMeteo);
  fill("recoltes", SIZES.recoltes, () => ({
    agriculteurId: "u" + ri(150), vergerId: "v" + ri(400), tourneeId: "t" + ri(50000),
    statut: pick(STATUTS_RECOLTE), urgente: rnd() < 0.1,
    dateSouhaitee: new Date(T0 - 30 * DAY + ri(450) * DAY), quantiteEstimee: r1(500 + rnd() * 5000),
  }));
  fill("alertes", SIZES.alertes, () => ({
    type: pick(["MATURITE", "PLUIE", "RAVAGEURS"]), vergerId: "v" + ri(400), agriculteurId: "u" + ri(150),
    statut: rnd() < 0.05 ? "NOUVELLE" : (rnd() < 0.5 ? "PRISE_EN_CHARGE" : "RESOLUE"),
    dateCreation: new Date(T0 + ri(180) * DAY + ri(86400) * 1000),
  }));
  fill("notifications", SIZES.notifications, () => ({
    destinataireId: "u" + ri(200), titre: "Notification", message: "Message de test",
    dateEnvoi: new Date(T0 + ri(180) * DAY + ri(86400) * 1000), lu: rnd() < 0.8,
  }));
  fill("affectations", SIZES.affectations, () => {
    const debut = T0 + ri(180) * DAY;
    return { ressourceId: "r" + ri(300), ressourceType: pick(["OUVRIER", "TRACTEUR", "BENNE", "MATERIEL"]),
      tourneeId: "t" + ri(50000), dateDebut: new Date(debut), dateFin: new Date(debut + (1 + ri(5)) * DAY), statut: "PLANIFIEE" };
  });
  fill("receptions", SIZES.receptions, () => ({
    tourneeId: "t" + ri(50000), benneId: "b" + ri(40), pressoirId: "p" + ri(5),
    dateReception: new Date(T0 + ri(180) * DAY), poids: r1(500 + rnd() * 2500), qualite: pick(["EXCELLENTE", "BONNE", "MOYENNE", "MAUVAISE"]),
  }));
}

// ---------- requêtes mesurées (celles de la slide B) ----------
function buildQueries() {
  const tournee = perf.getCollection("receptions").findOne({}).tourneeId;
  return [
    { nom: "Dernier relevé (meteo)", coll: "meteo", filter: { vergerId: "v200" }, sort: { dateReleve: -1 }, limit: 1 },
    { nom: "Mes récoltes", coll: "recoltes", filter: { agriculteurId: "u42", statut: "TERMINEE" }, sort: { dateSouhaitee: -1 }, limit: 20 },
    { nom: "Alertes à traiter", coll: "alertes", filter: { statut: "NOUVELLE" }, sort: { dateCreation: -1 }, limit: 20 },
    { nom: "Notifications non lues", coll: "notifications", filter: { destinataireId: "u42", lu: false }, sort: { dateEnvoi: -1 } },
    // pire cas : période libre dans l'avenir -> aucun conflit, il faut tout vérifier
    { nom: "Conflit d'affectation", coll: "affectations", limit: 1,
      filter: { ressourceId: "r42", dateDebut: { $lt: new Date("2027-06-03T00:00:00Z") }, dateFin: { $gt: new Date("2027-06-01T00:00:00Z") } } },
    { nom: "Réceptions d'une tournée", coll: "receptions", filter: { tourneeId: tournee } },
  ];
}

function cursorOf(q) {
  let cur = perf.getCollection(q.coll).find(q.filter);
  if (q.sort) cur = cur.sort(q.sort);
  if (q.limit) cur = cur.limit(q.limit);
  return cur;
}

function stagesOf(plan) {
  const out = [];
  (function walk(p) {
    if (!p) return;
    if (p.stage) out.push(p.stage);
    if (p.queryPlan) walk(p.queryPlan);
    if (p.inputStage) walk(p.inputStage);
    if (p.inputStages) p.inputStages.forEach(walk);
  })(plan);
  return out;
}
function mainStage(plan) {
  const s = stagesOf(plan);
  return s.includes("IXSCAN") ? "IXSCAN" : (s.includes("COLLSCAN") ? "COLLSCAN" : (s[0] || "?"));
}

// latence moyenne côté client (ms), après échauffement
function latency(q) {
  cursorOf(q).toArray();
  let t = Date.now();
  cursorOf(q).toArray();
  const one = Date.now() - t;
  const n = one > 200 ? 3 : (one > 20 ? 10 : 50);
  t = Date.now();
  for (let i = 0; i < n; i++) { cursorOf(q).toArray(); }
  return (Date.now() - t) / n;
}

function measure(q) {
  const ex = cursorOf(q).explain("executionStats");
  const es = ex.executionStats;
  return { stage: mainStage(ex.queryPlanner.winningPlan), docs: es.totalDocsExamined, keys: es.totalKeysExamined,
    returned: es.nReturned, serverMs: es.executionTimeMillis, ms: latency(q), ex: ex };
}

function brief(r) {
  return { stage: r.stage, nReturned: r.returned, totalKeysExamined: r.keys, totalDocsExamined: r.docs,
    executionTimeMillis: r.serverMs, winningPlan: r.ex.queryPlanner.winningPlan };
}

// ---------- coût en écriture ----------
function writeCost() {
  const n = Math.max(10000, Math.round(50000 * SCALE));
  const docs = [];
  for (let i = 0; i < n; i++) docs.push(makeMeteo(i));
  const run = (name, withIndex) => {
    const c = perf.getCollection(name);
    c.drop();
    if (withIndex) c.createIndex(INDEXES.meteo);
    const t = Date.now();
    for (let i = 0; i < docs.length; i += 10000) c.insertMany(docs.slice(i, i + 10000).map((d) => Object.assign({}, d)), { ordered: false });
    const ms = Date.now() - t;
    c.drop();
    return ms;
  };
  const sans = run("w_sans", false);
  const avec = run("w_avec", true);
  return { n: n, sans: sans, avec: avec };
}

// ====================== PROGRAMME ======================
if (!KEEP) generate(); else console.log("KEEP=1 : données existantes réutilisées");
const QUERIES = buildQueries();

console.log("\nPhase 1 - SANS index (tous les index sauf _id supprimés)...");
Object.keys(INDEXES).forEach((c) => perf.getCollection(c).dropIndexes());
const sans = QUERIES.map(measure);

console.log("Phase 2 - création des index...");
const creation = {};
Object.keys(INDEXES).forEach((c) => {
  const t = Date.now();
  perf.getCollection(c).createIndex(INDEXES[c]);
  creation[c] = Date.now() - t;
});

console.log("Phase 3 - AVEC index...");
const avec = QUERIES.map(measure);

let wc = null;
try { wc = writeCost(); } catch (e) { console.log("(coût d'écriture non mesuré : " + e.message + ")"); }

// ---------- résultats ----------
console.log("\n==================== RESULTATS (à reporter dans la slide) ====================");
console.log("Volumes : " + Object.keys(SIZES).map((k) => k + " " + fmt(SIZES[k])).join(" | "));
const lignes = QUERIES.map((q, i) => {
  const a = sans[i], b = avec[i];
  const gain = a.ms / Math.max(b.ms, 0.05);
  return {
    "Requête": q.nom,
    "Sans index": a.stage + " · " + fmt(a.docs) + " docs · " + fmtMs(a.ms) + " ms",
    "Avec index": b.stage + " · " + fmt(b.docs) + " docs · " + fmtMs(b.ms) + " ms",
    "Gain": "×" + (gain >= 100 ? fmt(Math.round(gain / 10) * 10) : fmt(gain)),
  };
});
console.table(lignes);

console.log("\nLignes à copier :");
lignes.forEach((l) => console.log("| " + l["Requête"] + " | " + l["Sans index"] + " | " + l["Avec index"] + " | " + l["Gain"] + " |"));

console.log("\nDétail (clés examinées, documents renvoyés, temps serveur 'executionTimeMillis') :");
console.table(QUERIES.map((q, i) => ({
  "Requête": q.nom, "renvoyés": avec[i].returned,
  "clés sans": sans[i].keys, "docs sans": sans[i].docs, "ms serveur sans": sans[i].serverMs,
  "clés avec": avec[i].keys, "docs avec": avec[i].docs, "ms serveur avec": avec[i].serverMs,
})));

console.log("\nCoût (espace disque des index et création) :");
console.table(Object.keys(INDEXES).map((c) => {
  let size = null;
  try { size = perf.getCollection(c).stats().totalIndexSize; } catch (e) { /* ignoré */ }
  return { "Collection": c, "Index": JSON.stringify(INDEXES[c]), "Taille (Mo)": size === null ? "?" : (size / 1048576).toFixed(1), "Création (ms)": creation[c] };
}));

if (wc) {
  console.log("Coût en écriture (insertion de " + fmt(wc.n) + " mesures météo) : sans index " + fmt(wc.sans) + " ms, avec index " + fmt(wc.avec) + " ms (+"
    + Math.round(((wc.avec - wc.sans) / Math.max(wc.sans, 1)) * 100) + " %)");
}

console.log("\n==================== EXTRAITS EXPLAIN (images de la slide) ====================");
console.log("--- AVANT l'index : " + QUERIES[0].nom + " ---");
console.log(JSON.stringify(brief(sans[0]), null, 2));
console.log("--- APRES l'index : " + QUERIES[0].nom + " ---");
console.log(JSON.stringify(brief(avec[0]), null, 2));
