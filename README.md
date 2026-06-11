# 🕹️ SF2 Turbo — Tirage de perso

Petite application pour la borne d'arcade du taf : tire un personnage **au hasard**
dans *Street Fighter II Turbo: Hyper Fighting*, histoire que tout le monde arrête de
prendre toujours le même 😄

Aucune installation, aucune dépendance, aucun build : c'est du HTML/CSS/JS pur.
Tu peux **double-cliquer sur `index.html`** pour l'ouvrir directement, ou l'héberger
gratuitement sur **GitHub Pages**.

## 🎮 Les 3 modes

| Mode | Ce que ça fait |
|------|----------------|
| **🎯 Solo** | Un bouton → un perso tiré au hasard (avec animation "machine à sous"). |
| **⚔️ Versus** | Tire un perso pour le Joueur 1 **et** le Joueur 2 d'un coup. Option « éviter le miroir » pour avoir deux persos différents. |
| **🏆 Championnat** | Tournoi toutes-rondes : on entre les noms, chacun affronte chacun, on tire les persos par match et on compte les points. Classement sauvegardé automatiquement. |

Roster : les **12 combattants jouables** de SF2 Turbo (les 8 World Warriors +
Balrog, Vega, Sagat, M. Bison).

## 🏆 Comment marche le mode Championnat

C'est un **round-robin** (toutes-rondes) : chaque joueur affronte tous les autres une fois.
C'est le format le plus juste et le plus fun pour 3 à 6 personnes (tout le monde joue autant).

1. Entre les noms des joueurs (minimum 2).
2. Choisis le format des matchs :
   - **Best of 3** → premier à **2 manches** gagnées.
   - **Best of 5** → premier à **3 manches** gagnées.
3. Lance le tournoi. Pour chaque match :
   - clique sur **🎲 Tirer persos** pour attribuer un perso aléatoire à chacun,
   - clique sur **+ manche [nom]** à chaque manche gagnée. Le match se clôt tout seul
     quand quelqu'un atteint le nombre de manches gagnantes.
4. Le **classement** se met à jour en direct :
   - **3 points** par match gagné,
   - en cas d'égalité de points, on départage à la **différence de manches**
     (manches gagnées − manches perdues).

> Le tournoi est sauvegardé dans le navigateur (localStorage) : tu peux fermer/rouvrir
> la page sans rien perdre. Le bouton **« Nouveau tournoi »** remet tout à zéro.

## 🚀 Héberger sur GitHub Pages (gratuit)

1. Crée un dépôt sur GitHub (par ex. `sf2-tirage`).
2. Depuis ce dossier, en ligne de commande :
   ```bash
   git init
   git add .
   git commit -m "SF2 Turbo - tirage de perso"
   git branch -M main
   git remote add origin https://github.com/<ton-pseudo>/sf2-tirage.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Source : `main` / `/ (root)`** → Save.
4. Au bout d'une minute, ton appli est en ligne à l'adresse :
   `https://<ton-pseudo>.github.io/sf2-tirage/`

C'est cette URL que tu mets sur la borne. 🎉

## 🛠️ Modifier le projet

- **Changer/ajouter des persos** → édite `data.js` (nom, drapeau, couleur).
- **Changer les couleurs / le style** → `styles.css`.
- **Changer la logique** (animations, règles du tournoi) → `app.js`.

## 📁 Structure

```
index.html   → la page et les 3 vues
styles.css   → l'habillage rétro arcade
data.js      → la liste des 12 personnages
app.js       → toute la logique (tirage, versus, championnat)
```

Bon tournoi ! 🥋
