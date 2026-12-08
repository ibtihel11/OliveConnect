// OliveConnect : création des comptes de connexion (un par acteur).
// Exécution : mongosh "mongodb://localhost:27017" creer-comptes.js
// ou, dans MongoDB Compass : console « MONGOSH », coller ce fichier, Entrée.
// Mot de passe de tous les comptes : Olive2026!  (stocké haché en BCrypt, comme le fait le backend)
// Ce script ne supprime aucun compte existant.

const DB_NAME = 'oliveconnect';           // base du backend (spring.data.mongodb.uri)
const database = db.getSiblingDB(DB_NAME);

if (!database.getCollectionNames().includes('vergers')) {
  print('Base "' + DB_NAME + '" introuvable ou vide (collection "vergers" absente).');
  print('Bases disponibles : ' + db.getMongo().getDBNames().join(', '));
  print('Corrigez DB_NAME en haut du fichier puis relancez.');
} else {
  const comptes = [
  {
    "_id": "u-agri1",
    "nom": "Ben Salah",
    "prenom": "Ahmed",
    "email": "agriculteur1@oliveconnect.tn",
    "motDePasse": "$2a$10$FzXb8IUKwteafInB.UXbDex46/HaMwqYZgIZcNYoM0hxvwD7u5m6u",
    "telephone": "98 123 456",
    "role": "AGRICULTEUR",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-agri2",
    "nom": "Trabelsi",
    "prenom": "Fatma",
    "email": "agriculteur2@oliveconnect.tn",
    "motDePasse": "$2a$10$31/KaoCosuUsJjLzKXYzoeKcAxusz0CXWuosM25B7JKBoeUlAmLLG",
    "telephone": "97 234 567",
    "role": "AGRICULTEUR",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-collecte",
    "nom": "Jebali",
    "prenom": "Karim",
    "email": "collecte@oliveconnect.tn",
    "motDePasse": "$2a$10$jl3LkTVpM1ZrHucBN9GeGeMtVEt9P8lYfrSrp1djulgj17VhQdxKm",
    "telephone": "96 345 678",
    "role": "RESPONSABLE_COLLECTE",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-chef",
    "nom": "Gharbi",
    "prenom": "Mohamed",
    "email": "chef@oliveconnect.tn",
    "motDePasse": "$2a$10$sd3v2tBa.XtAwST/9jXR0O0N6SOtNppv.AvuaTPPfpUJGnzGgswXe",
    "telephone": "95 456 789",
    "role": "CHEF_EQUIPE",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-logistique",
    "nom": "Mansouri",
    "prenom": "Sami",
    "email": "logistique@oliveconnect.tn",
    "motDePasse": "$2a$10$zN0cYS/pdv0XORTkb62GHu9MDDX5a3D7w4qnTKx0/MsUwcG6G4RNq",
    "telephone": "94 567 890",
    "role": "RESPONSABLE_LOGISTIQUE",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-pressoir",
    "nom": "Hamdi",
    "prenom": "Leila",
    "email": "pressoir@oliveconnect.tn",
    "motDePasse": "$2a$10$QrZySyAY6/pQN0KV.QqECepTjMH1LS81OazwLQF3Y0/MHvsvagId2",
    "telephone": "93 678 901",
    "role": "RESPONSABLE_PRESSOIR",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-pressoir2",
    "nom": "Khelifi",
    "prenom": "Nadia",
    "email": "pressoir2@oliveconnect.tn",
    "motDePasse": "$2a$10$yEu0hydl7BJpcS8SJpd8uucECXUYuTkiuTF4bizykbOPO9/bR6V1y",
    "telephone": "92 789 012",
    "role": "RESPONSABLE_PRESSOIR",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  },
  {
    "_id": "u-admin",
    "nom": "Zouari",
    "prenom": "Walid",
    "email": "administrateur@oliveconnect.tn",
    "motDePasse": "$2a$10$zQJ.VyMh.mgP36V.3AdPwe8/kh7wkcfPGkk/tSnwkRWV/u7VvTg2u",
    "telephone": "91 890 123",
    "role": "ADMINISTRATEUR",
    "actif": true,
    "_class": "tn.oliveconnect.m1_collectes.entity.Utilisateur"
  }
];

  // Les identifiants (_id) sont ceux des données déjà présentes (vergers, tournées, notifications…) :
  // chaque acteur retrouve donc immédiatement ses données.
  let crees = 0;
  comptes.forEach(function (c) {
    const autre = database.utilisateurs.findOne({ email: c.email, _id: { $ne: c._id } });
    if (autre) { print('IGNORE  ' + c.email + ' : cet email appartient déjà à un autre compte'); return; }
    database.utilisateurs.replaceOne({ _id: c._id }, c, { upsert: true });
    crees++;
    print('OK      ' + c.role.padEnd(24) + c.email);
  });
  print(crees + ' comptes prêts sur ' + comptes.length + '. Mot de passe : Olive2026!');
}