const mask = d => {
  const x = { ...d };
  Object.keys(x).forEach(k => { if (typeof x[k] === 'string' && x[k].startsWith('$2')) x[k] = x[k].slice(0, 7) + '...'; });
  return x;
};
db.getMongo().getDBNames().forEach(n => {
  const c = db.getSiblingDB(n).getCollectionNames();
  if (c.includes('utilisateurs')) {
    print('BASE: ' + n + '   (contient vergers: ' + c.includes('vergers') + ')');
    db.getSiblingDB(n).utilisateurs.find().forEach(d => printjson(mask(d)));
  }
});
