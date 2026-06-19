// ============================================================
//  SF2 Turbo — Tirage de perso
//  Logique : navigation, tirage solo, versus, championnat.
//  Aucune dépendance, tout en vanilla JS.
// ============================================================

/* ---------- Petits utilitaires ---------- */
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Tire un perso au hasard ; on peut exclure une liste de noms.
function persoAuHasard(exclus = []) {
  const dispo = PERSONNAGES.filter((p) => !exclus.includes(p.nom));
  const liste = dispo.length ? dispo : PERSONNAGES;
  return liste[Math.floor(Math.random() * liste.length)];
}

// Applique un perso à une carte (drapeau, nom, teinte de fond).
function afficherPerso(carte, elDrapeau, elNom, p) {
  elDrapeau.textContent = p.pays;
  elNom.textContent = p.nom;
  carte.style.background = `linear-gradient(180deg, ${p.couleur}66, #11142f 75%)`;
}

/* ---------- Son (WebAudio, optionnel) ---------- */
let sonActif = false;
let audioCtx = null;

function bip(freq = 600, duree = 0.05, forme = "square") {
  if (!sonActif) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = forme;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duree);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duree);
  } catch (e) { /* son non dispo : on ignore */ }
}

$("#son-toggle").addEventListener("click", function () {
  sonActif = !sonActif;
  this.textContent = sonActif ? "🔊 Son" : "🔇 Son";
  if (sonActif) bip(880, 0.12, "triangle");
});

/* ---------- Animation "machine à sous" ---------- */
// Décide d'abord le résultat (final), puis fait défiler avant de s'arrêter.
function animerTirage(carte, elDrapeau, elNom, final, onDone) {
  carte.classList.add("roule");
  let delai = 45;
  const tic = () => {
    afficherPerso(carte, elDrapeau, elNom, persoAuHasard());
    bip(500 + Math.random() * 300, 0.02, "square");
    delai *= 1.13; // ralentit progressivement (ease-out)
    if (delai < 400) {
      setTimeout(tic, delai);
    } else {
      afficherPerso(carte, elDrapeau, elNom, final);
      carte.classList.remove("roule");
      carte.classList.add("gagne");
      setTimeout(() => carte.classList.remove("gagne"), 450);
      bip(880, 0.18, "triangle");
      if (onDone) onDone();
    }
  };
  tic();
}

/* ============================================================
   NAVIGATION ENTRE LES VUES
   ============================================================ */
$$(".onglet").forEach((onglet) => {
  onglet.addEventListener("click", () => {
    const vue = onglet.dataset.vue;
    $$(".onglet").forEach((o) => o.classList.toggle("actif", o === onglet));
    $$(".vue").forEach((v) => v.classList.remove("active"));
    $("#vue-" + vue).classList.add("active");
  });
});

/* ============================================================
   MODE SOLO
   ============================================================ */
const btnSolo = $("#btn-solo");
btnSolo.addEventListener("click", () => {
  btnSolo.disabled = true;
  const final = persoAuHasard();
  animerTirage($("#carte-solo"), $("#solo-drapeau"), $("#solo-nom"), final, () => {
    btnSolo.disabled = false;
  });
});

/* ============================================================
   MODE VERSUS
   ============================================================ */
const btnVersus = $("#btn-versus");
btnVersus.addEventListener("click", () => {
  btnVersus.disabled = true;
  const final1 = persoAuHasard();
  const eviterMiroir = $("#eviter-miroir").checked;
  const final2 = persoAuHasard(eviterMiroir ? [final1.nom] : []);

  let restants = 2;
  const fini = () => { if (--restants === 0) btnVersus.disabled = false; };

  animerTirage($("#carte-j1"), $("#j1-drapeau"), $("#j1-nom"), final1, fini);
  animerTirage($("#carte-j2"), $("#j2-drapeau"), $("#j2-nom"), final2, fini);
});

/* ============================================================
   MODE CHAMPIONNAT (toutes-rondes / round-robin)
   ============================================================ */
const CLE_STOCKAGE = "sf2-championnat";
let joueurs = [];      // noms en attente d'inscription
let tournoi = null;    // tournoi en cours (ou null)

/* ---- Chargement éventuel d'un tournoi sauvegardé ---- */
function chargerTournoi() {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (brut) tournoi = JSON.parse(brut);
  } catch (e) { tournoi = null; }
}
function sauverTournoi() {
  try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(tournoi)); } catch (e) {}
}

/* ---- Inscription des joueurs ---- */
const champNom = $("#champ-nom");
const btnAjouter = $("#btn-ajouter");
const btnDemarrer = $("#btn-demarrer");

function ajouterJoueur() {
  const nom = champNom.value.trim();
  if (!nom) return;
  if (joueurs.some((j) => j.toLowerCase() === nom.toLowerCase())) {
    champNom.value = "";
    return; // pas de doublon
  }
  joueurs.push(nom);
  champNom.value = "";
  champNom.focus();
  renderInscription();
}

btnAjouter.addEventListener("click", ajouterJoueur);
champNom.addEventListener("keydown", (e) => { if (e.key === "Enter") ajouterJoueur(); });

function renderInscription() {
  const ul = $("#liste-joueurs");
  ul.innerHTML = "";
  joueurs.forEach((nom, i) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = (i + 1) + ". " + nom;
    const btn = document.createElement("button");
    btn.textContent = "✕";
    btn.title = "Retirer";
    btn.addEventListener("click", () => {
      joueurs.splice(i, 1);
      renderInscription();
    });
    li.appendChild(span);
    li.appendChild(btn);
    ul.appendChild(li);
  });
  btnDemarrer.disabled = joueurs.length < 2;
}

/* ---- Génération du calendrier (chacun affronte chacun) ---- */
function genererMatchs(n) {
  const matchs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      matchs.push({
        j1: i, j2: j,
        persoJ1: null, persoJ2: null,
        scoreJ1: 0, scoreJ2: 0,
        termine: false, gagnant: null,
      });
    }
  }
  return matchs;
}

btnDemarrer.addEventListener("click", () => {
  if (joueurs.length < 2) return;
  tournoi = {
    joueurs: [...joueurs],
    manchesGagnantes: parseInt($("#manches-gagnantes").value, 10),
    matchs: genererMatchs(joueurs.length),
  };
  sauverTournoi();
  renderTournoi();
});

$("#btn-reset").addEventListener("click", () => {
  if (!confirm("Démarrer un nouveau tournoi ? Le classement actuel sera effacé.")) return;
  tournoi = null;
  joueurs = [];
  localStorage.removeItem(CLE_STOCKAGE);
  renderInscription();
  renderTournoi();
});

/* ---- Calcul du classement ---- */
function calculerClassement() {
  const stats = tournoi.joueurs.map((nom, i) => ({
    i, nom, victoires: 0, defaites: 0, manchesPour: 0, manchesContre: 0,
  }));
  tournoi.matchs.forEach((m) => {
    if (!m.termine) return;
    stats[m.j1].manchesPour += m.scoreJ1;
    stats[m.j1].manchesContre += m.scoreJ2;
    stats[m.j2].manchesPour += m.scoreJ2;
    stats[m.j2].manchesContre += m.scoreJ1;
    if (m.gagnant === m.j1) { stats[m.j1].victoires++; stats[m.j2].defaites++; }
    else                    { stats[m.j2].victoires++; stats[m.j1].defaites++; }
  });
  stats.forEach((s) => {
    s.points = s.victoires * 3;          // 3 points par match gagné
    s.diff = s.manchesPour - s.manchesContre;
  });
  // tri : points, puis différence de manches, puis manches pour
  stats.sort((a, b) => b.points - a.points || b.diff - a.diff || b.manchesPour - a.manchesPour);
  return stats;
}

/* ---- Affichage du tournoi ---- */
function renderTournoi() {
  const config = $("#champ-config");
  const tourn = $("#champ-tournoi");

  if (!tournoi) {
    config.classList.remove("cache");
    tourn.classList.add("cache");
    return;
  }
  config.classList.add("cache");
  tourn.classList.remove("cache");

  // -- Classement --
  const stats = calculerClassement();
  const tbody = $("#table-classement tbody");
  tbody.innerHTML = "";
  stats.forEach((s, rang) => {
    const tr = document.createElement("tr");
    if (rang === 0 && s.points > 0) tr.classList.add("premier");
    const signe = s.diff > 0 ? "+" : "";
    tr.innerHTML =
      `<td>${rang + 1}</td>` +
      `<td>${rang === 0 && s.points > 0 ? "👑 " : ""}${echapper(s.nom)}</td>` +
      `<td>${s.victoires}</td>` +
      `<td>${s.defaites}</td>` +
      `<td>${signe}${s.diff}</td>` +
      `<td><strong>${s.points}</strong></td>`;
    tbody.appendChild(tr);
  });

  // -- Liste des matchs --
  const cont = $("#liste-matchs");
  cont.innerHTML = "";
  tournoi.matchs.forEach((m, idx) => {
    cont.appendChild(renderMatch(m, idx));
  });
}

function renderMatch(m, idx) {
  const n1 = tournoi.joueurs[m.j1];
  const n2 = tournoi.joueurs[m.j2];
  const div = document.createElement("div");
  div.className = "match" + (m.termine ? " joue" : "");

  const tag1 = m.termine && m.gagnant === m.j1 ? ' <span class="gagnant-tag">✔</span>' : "";
  const tag2 = m.termine && m.gagnant === m.j2 ? ' <span class="gagnant-tag">✔</span>' : "";

  div.innerHTML =
    `<div class="match-titre">Match ${idx + 1}${m.termine ? " · terminé" : ""}</div>` +
    `<div class="match-corps">` +
      `<div class="match-cote">` +
        `<div class="pname">${echapper(n1)}${tag1}</div>` +
        `<div class="pperso">${m.persoJ1 ? m.persoJ1 : "—"}</div>` +
        `<div class="pname" style="font-size:18px;margin-top:6px">${m.scoreJ1}</div>` +
      `</div>` +
      `<div class="mini-vs">VS</div>` +
      `<div class="match-cote">` +
        `<div class="pname">${echapper(n2)}${tag2}</div>` +
        `<div class="pperso">${m.persoJ2 ? m.persoJ2 : "—"}</div>` +
        `<div class="pname" style="font-size:18px;margin-top:6px">${m.scoreJ2}</div>` +
      `</div>` +
    `</div>`;

  const actions = document.createElement("div");
  actions.className = "match-actions";

  if (!m.termine) {
    // Tirage des persos du match
    const btnTirage = boutonSecondaire(m.persoJ1 ? "🎲 Re-tirer" : "🎲 Tirer persos");
    btnTirage.addEventListener("click", () => {
      const p1 = persoAuHasard();
      const p2 = persoAuHasard([p1.nom]); // persos distincts pour le tournoi
      m.persoJ1 = `${p1.pays} ${p1.nom}`;
      m.persoJ2 = `${p2.pays} ${p2.nom}`;
      bip(740, 0.12, "triangle");
      sauverTournoi();
      renderTournoi();
    });
    actions.appendChild(btnTirage);

    // Boutons "manche gagnée"
    const btn1 = boutonSecondaire(`+ manche ${n1}`);
    btn1.addEventListener("click", () => marquerManche(m, m.j1));
    const btn2 = boutonSecondaire(`+ manche ${n2}`);
    btn2.addEventListener("click", () => marquerManche(m, m.j2));
    actions.appendChild(btn1);
    actions.appendChild(btn2);
  } else {
    // Match terminé : possibilité d'annuler
    const btnAnnuler = boutonSecondaire("↩ Rejouer");
    btnAnnuler.classList.add("danger");
    btnAnnuler.addEventListener("click", () => {
      m.scoreJ1 = 0; m.scoreJ2 = 0; m.termine = false; m.gagnant = null;
      sauverTournoi();
      renderTournoi();
    });
    actions.appendChild(btnAnnuler);
  }

  div.appendChild(actions);
  return div;
}

// Ajoute une manche gagnée à un joueur ; clôt le match si le seuil est atteint.
function marquerManche(m, joueurIdx) {
  if (m.termine) return;
  if (joueurIdx === m.j1) m.scoreJ1++; else m.scoreJ2++;
  const seuil = tournoi.manchesGagnantes;
  if (m.scoreJ1 >= seuil || m.scoreJ2 >= seuil) {
    m.termine = true;
    m.gagnant = m.scoreJ1 > m.scoreJ2 ? m.j1 : m.j2;
    bip(990, 0.2, "triangle");
  } else {
    bip(660, 0.06, "square");
  }
  sauverTournoi();
  renderTournoi();
}

/* ---- Petits helpers UI ---- */
function boutonSecondaire(texte) {
  const b = document.createElement("button");
  b.className = "bouton-secondaire";
  b.textContent = texte;
  return b;
}
// Échappe le texte saisi par l'utilisateur avant injection en HTML.
function echapper(txt) {
  const d = document.createElement("div");
  d.textContent = txt;
  return d.innerHTML;
}

/* ============================================================
   CLASSEMENT MENSUEL (indépendant du championnat)
   Les joueurs s'inscrivent une fois, puis on clique « +1 » à
   chaque victoire. Les scores sont comptés par mois et le mois
   en cours est détecté automatiquement.
   ============================================================ */
const CLE_SCORES = "sf2-scores-mensuels";
let scoresData = { roster: [], scores: {} }; // { roster:[noms], scores:{ "2026-06":{nom:nbVictoires} } }
let moisAffiche = null;

const MOIS_FR = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

function chargerScores() {
  try {
    const brut = localStorage.getItem(CLE_SCORES);
    if (brut) {
      const d = JSON.parse(brut);
      scoresData = { roster: d.roster || [], scores: d.scores || {} };
    }
  } catch (e) { scoresData = { roster: [], scores: {} }; }
  moisAffiche = moisCourant();
}
function sauverScores() {
  try { localStorage.setItem(CLE_SCORES, JSON.stringify(scoresData)); } catch (e) {}
}

// Clé du mois courant au format "AAAA-MM".
function moisCourant() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function formaterMois(cle) {
  const [annee, mois] = cle.split("-");
  return MOIS_FR[parseInt(mois, 10) - 1] + " " + annee;
}
// Liste des mois proposés : le mois courant + tous ceux ayant des scores.
function moisDisponibles() {
  const set = new Set([moisCourant(), ...Object.keys(scoresData.scores)]);
  return [...set].sort().reverse();
}
function scoreDe(nom, cle) {
  return (scoresData.scores[cle] && scoresData.scores[cle][nom]) || 0;
}

function ajusterScore(nom, delta) {
  const cle = moisAffiche;
  if (!scoresData.scores[cle]) scoresData.scores[cle] = {};
  scoresData.scores[cle][nom] = Math.max(0, scoreDe(nom, cle) + delta);
  bip(delta > 0 ? 880 : 440, 0.06, "square");
  sauverScores();
  renderScores();
}

const scoreNom = $("#score-nom");
function ajouterJoueurScore() {
  const nom = scoreNom.value.trim();
  if (!nom) return;
  if (scoresData.roster.some((j) => j.toLowerCase() === nom.toLowerCase())) {
    scoreNom.value = "";
    return; // pas de doublon
  }
  scoresData.roster.push(nom);
  scoreNom.value = "";
  scoreNom.focus();
  sauverScores();
  renderScores();
}
$("#btn-ajouter-score").addEventListener("click", ajouterJoueurScore);
scoreNom.addEventListener("keydown", (e) => { if (e.key === "Enter") ajouterJoueurScore(); });

function supprimerJoueurScore(nom) {
  if (!confirm("Retirer " + nom + " du classement ? Ses scores de tous les mois seront effacés.")) return;
  scoresData.roster = scoresData.roster.filter((j) => j !== nom);
  Object.keys(scoresData.scores).forEach((cle) => { delete scoresData.scores[cle][nom]; });
  sauverScores();
  renderScores();
}

$("#select-mois").addEventListener("change", (e) => {
  moisAffiche = e.target.value;
  renderScores();
});

$("#btn-reset-mois").addEventListener("click", () => {
  if (!confirm("Remettre à zéro tous les scores de " + formaterMois(moisAffiche) + " ?")) return;
  scoresData.scores[moisAffiche] = {};
  sauverScores();
  renderScores();
});

function renderScores() {
  // -- Sélecteur de mois --
  const select = $("#select-mois");
  select.innerHTML = "";
  moisDisponibles().forEach((cle) => {
    const opt = document.createElement("option");
    opt.value = cle;
    opt.textContent = formaterMois(cle) + (cle === moisCourant() ? " (en cours)" : "");
    if (cle === moisAffiche) opt.selected = true;
    select.appendChild(opt);
  });

  // -- Classement du mois affiché --
  const cont = $("#liste-scores");
  cont.innerHTML = "";
  const classement = scoresData.roster
    .map((nom) => ({ nom, pts: scoreDe(nom, moisAffiche) }))
    .sort((a, b) => b.pts - a.pts || a.nom.localeCompare(b.nom));

  $("#scores-vide").style.display = classement.length ? "none" : "block";

  classement.forEach((j, rang) => {
    const ligne = document.createElement("div");
    const leader = rang === 0 && j.pts > 0;
    ligne.className = "score-ligne" + (leader ? " leader" : "");
    ligne.innerHTML =
      `<span class="score-rang">${rang + 1}</span>` +
      `<span class="score-nom">${leader ? "👑 " : ""}${echapper(j.nom)}</span>` +
      `<div class="score-controle">` +
        `<button class="bouton-rond moins" data-action="moins" title="Retirer une victoire">−</button>` +
        `<span class="score-val">${j.pts}</span>` +
        `<button class="bouton-rond plus" data-action="plus">+1</button>` +
      `</div>` +
      `<button class="score-suppr" data-action="suppr" title="Retirer le joueur">✕</button>`;
    ligne.querySelector('[data-action="plus"]').addEventListener("click", () => ajusterScore(j.nom, +1));
    ligne.querySelector('[data-action="moins"]').addEventListener("click", () => ajusterScore(j.nom, -1));
    ligne.querySelector('[data-action="suppr"]').addEventListener("click", () => supprimerJoueurScore(j.nom));
    cont.appendChild(ligne);
  });
}

/* ---- Démarrage ---- */
chargerTournoi();
renderInscription();
renderTournoi();
chargerScores();
renderScores();
