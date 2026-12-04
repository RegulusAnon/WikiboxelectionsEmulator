# Wikibox Elections Emulator

[English](README.md) · [Português (BR)](README.pt-BR.md) · [Español](README.es.md) · **Français** · [Русский](README.ru.md)

Éditeur visuel d’**infobox électorales façon Wikipédia** (Vector 2022, Vector classique, MonoBook et mode sombre), 100 % côté client : HTML + CSS + JavaScript pur, sans serveur, sans dépendances externes et sans compilation. Il fonctionne hors ligne et se publie directement sur **GitHub Pages**.

Powered by Pantheon Team

## Fonctionnalités

- **Modèles :** premier tour (candidats illimités), second tour, projection de vote / sondage, **primaires**, **législatives** (tableau des partis par chambre), **référendum** et à partir de zéro.
- **3 formats d’infobox** (Général → Format de l’infobox), choisis automatiquement selon le type d’élection :
  - *Candidats* — `{{Infobox election}}` (présidentielles et primaires : délégués, scrutins remportés, lignes centrées du type « N délégués en jeu / M nécessaires »).
  - *Tableau des partis* — `{{Infobox legislative election}}` : une ou plusieurs chambres, chacune avec les sièges à pourvoir, la majorité (automatique), la participation et un tableau Parti | Chef | Voix | % | Sièges | +/– (le +/– est calculé à partir des sièges précédents).
  - *Référendum* — `{{Infobox referendum}}` : question, options (Oui/Non ou plus), icônes ✔/✘, lignes exprimés/nuls/total/participation et barre de résultats avec repère à 50 % (ou tout autre seuil).
- **Aperçu en direct** fidèle au rendu de Wikipédia, avec tableau des résultats façon `{{Election box}}` et cadre d’article optionnel.
- **Contrôle total des champs :** nom, dates (un ou deux tours), pays, drapeau, type, élection précédente/suivante, inscrits, participation, blancs et nuls, abstention, écart, évolution, sièges, grands électeurs, colistier, alliance, fonction précédente, champs et lignes personnalisés, « avant/après l’élection », cartes et images multiples.
- **Calculs automatiques** (pourcentages, totaux, participation, abstention, écart) que vous pouvez remplacer à la main.
- **Apparence :** couleurs, police, tailles, alignement, largeur, candidats par ligne, forme/proportions/bordure des photos, barre de couleur du parti.
- **Export :** PNG (1×–4×, fond transparent ou blanc), SVG, HTML avec CSS intégré, wikicode et JSON.
- **Bibliothèque** de couleurs de partis (Brésil, États-Unis, Royaume-Uni, France, Espagne, Portugal, Allemagne, Russie, Argentine, Mexique + palette neutre), drapeaux intégrés, et vos propres partis/drapeaux (import/export de la bibliothèque).
- **Annuler/Rétablir**, nouveau, ouvrir/enregistrer, sauvegarde automatique dans le navigateur, glisser-déposer un `.json` pour l’ouvrir.
- **5 langues complètes :** Português (BR), English, Español, Français, Русский — interface et libellés de la boîte. La langue de la boîte peut différer de celle de l’interface.

## Structure

```
/
├── index.html          ← racine : détecte la langue du navigateur (ou ?lang=xx)
├── pt/index.html       ← version portugaise
├── en/index.html       ← version anglaise
├── es/index.html       ← version espagnole
├── fr/index.html       ← version française
├── ru/index.html       ← version russe
├── css/app.css         ← styles de l’interface de l’éditeur
├── js/
│   ├── i18n.js         ← toutes les traductions (interface + libellés de la boîte)
│   ├── render.js       ← génère le HTML/CSS des boîtes (aperçu et exports)
│   ├── state.js        ← modèle de données, annuler/rétablir, sauvegarde auto
│   ├── templates.js    ← les modèles intégrés
│   ├── library.js      ← couleurs des partis et drapeaux
│   ├── editor.js       ← panneau d’édition
│   ├── export.js       ← PNG, SVG, HTML, wikicode, JSON
│   └── app.js          ← mise en page, barre d’outils, fenêtres, raccourcis
├── README*.md          ← ce fichier en 5 langues
└── .nojekyll           ← fait servir les fichiers tels quels par GitHub Pages
```

Les pages de langue ne font que quelques lignes : elles définissent `window.WBE_LANG` et chargent les mêmes fichiers de `css/` et `js/`. Aucun code n’est dupliqué : une correction dans `js/` s’applique à toutes les langues.

## Publier sur GitHub Pages

1. Créez un dépôt sur GitHub (par exemple `wikibox-elections-emulator`).
2. Envoyez **le contenu** de ce dossier à la racine du dépôt (`index.html` doit être à la racine) :
   ```bash
   cd wikibox-elections-emulator
   git init
   git add .
   git commit -m "Wikibox Elections Emulator"
   git branch -M main
   git remote add origin https://github.com/VOTRE-UTILISATEUR/wikibox-elections-emulator.git
   git push -u origin main
   ```
   Ou, sur le site : **Add file → Upload files**, puis glissez tous les fichiers et dossiers.
3. Dans le dépôt : **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choisissez `main` et le dossier `/ (root)`, puis cliquez sur **Save**.
4. Au bout d’une ou deux minutes, le site sera en ligne à :
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/` (détection automatique de la langue)
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/pt/`
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/en/`
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/es/`
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/fr/`
   - `https://VOTRE-UTILISATEUR.github.io/wikibox-elections-emulator/ru/`

Domaine personnalisé : **Settings → Pages → Custom domain**. Les sous-domaines par langue (ex. `fr.votredomaine.com`) fonctionnent aussi : publiez chaque dossier comme un site distinct, copiez `css/` et `js/` avec lui et, dans la page, remplacez `window.WBE_BASE` par `'./'` et les chemins `../` par `./`.

## Utilisation hors ligne / en local

Ouvrez simplement `index.html` (ou `fr/index.html`, etc.) dans le navigateur — aucun serveur n’est nécessaire. Les scripts sont classiques (pas des modules ES), justement pour fonctionner via `file://`.

## Langues

- Le sélecteur se trouve en haut à droite ; chaque bouton ouvre le dossier de la langue.
- La page racine choisit la langue dans cet ordre : `?lang=xx` → dernière langue utilisée → langue du navigateur → portugais.
- Le projet en cours est conservé quand vous changez de langue (sauvegarde locale automatique).
- Dans **Général → Langue de la boîte**, vous pouvez produire l’infobox/le wikicode dans une autre langue que celle de l’interface.

**Ajouter une langue :** copiez le bloc `D.en` de `js/i18n.js` (et son complément `Object.assign(D.en, …)` plus bas), traduisez-le, ajoutez le code dans `WBE.LANGS`, `WBE.LANG_NAMES`, `WBE.LANG_HTML` et dans `WBE.LOCALES` (`js/render.js`), puis créez le dossier `xx/index.html` en copiant un dossier existant avec `window.WBE_LANG = 'xx'`.

## Remarques sur l’export

- Les **PNG/SVG** sont générés avec `<foreignObject>` (sans bibliothèque). Les images externes ne sont incluses que si leur serveur autorise CORS ; pour être sûr, utilisez **Importer** (l’image fait alors partie du projet). Safari peut bloquer l’export PNG ; dans ce cas, utilisez Chrome/Firefox/Edge ou exportez en SVG.
- Le **wikicode** utilise les noms de paramètres de la Wikipédia anglophone (`nominee1`, `colour1`, `popular_vote1`, `1blank`/`1data1`, `delegate_count1`, `party1`/`leader1`/`seats1`/`last_election1`, `yes`/`no`/`electorate` …). Les élections avec candidats exportent `{{Infobox election}}` + `{{Election box …}}` ; les législatives, `{{Infobox legislative election}}` + une wikitable de résultats par chambre ; les référendums, `{{Infobox referendum}}` + `{{Referendum}}`. Les autres Wikipédias ont leurs propres modèles (Infobox Élection, Info/Eleição, Ficha de elección…) : il peut être nécessaire d’adapter les noms ; les libellés et les nombres suivent déjà la langue de la boîte. Les images doivent être sur Wikimedia Commons : remplissez le champ « Nom du fichier sur Commons (wikicode) » de chaque image. L’infobox de Wikipédia accepte au plus 9 candidats ; le tableau `{{Election box}}` les inclut tous.
- Les couleurs de partis intégrées sont des approximations et peuvent être ajustées.

## Raccourcis clavier

`Ctrl+Z` annuler · `Ctrl+Y` / `Ctrl+Shift+Z` rétablir · `Ctrl+S` enregistrer en JSON · `Ctrl+O` ouvrir · `Ctrl+E` exporter · `Échap` ferme les fenêtres · `Ctrl + molette` zoom de l’aperçu.

## Mise en forme dans les champs texte

`'''gras'''` · `''italique''` · `[[Article|texte]]` (couleur de lien) · `<br>` ou Entrée pour un retour à la ligne.

---

Powered by Pantheon Team
