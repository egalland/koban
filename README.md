# Kōban — Le quiz du shōgun

[Jouer à Kōban](https://koban.emmanuel-galland117.chatgpt.site)

Maître Genzō confie 250 000 kōbans à ton équipe. Tu peux aussi relever le défi en solo. La monnaie est fictive, sans achat ni gain réel.

## Entrer dans le dojo

- Clique sur ton pseudo pour le modifier. Tu peux jouer sans compte.
- Lance une partie en solo ou crée un salon pour deux à six joueurs. Les salons ouverts et verrouillés apparaissent à l’accueil. Les parties solo restent hors de l’annuaire.
- Partage le code à six caractères ou le lien d’invitation. L’accès à un salon verrouillé exige ce code. L’hôte peut changer le verrouillage en cours de partie.
- Chaque partenaire dispose de sa propre main. Son curseur coloré indique son nom et le montant qu’il transporte. La position reste relative à la trappe ou à la réserve, y compris si l’un joue sur ordinateur et l’autre sur téléphone.
- Active la voix depuis la barre supérieure. La voix grave de Genzō est intégrée. La roue dentée permet de l’écouter, de régler le débit ou de choisir une autre voix française de ton appareil. Le haut-parleur de la bulle relit la réplique. Le jeu reste intégralement lisible en silence.

## Prendre les pièces

Le plateau présente 50 pièces de 5 000 kōbans. Utilise le sélecteur pour prendre une pièce, cinq, dix ou tout l’or disponible à cet endroit. La sélection est personnelle.

- À la souris, maintiens le bouton gauche sur une pièce. Au doigt, touche-la et fais-la glisser. Relâche sur la trappe ou la réponse choisie.
- Reprends une pile pour la déplacer vers une autre trappe ou la réserve. Tu peux aussi la repositionner sur la même trappe.
- Appuie sur Échap ou relâche hors du plateau pour annuler. Si le temps s’écoule pendant le geste, le dernier emplacement confirmé fait foi.
- Les mains sont indépendantes. Les pièces tenues sont réservées au joueur qui les a saisies. L’hôte peut valider une fois toutes les pièces reposées et la réserve vide.
- Au clavier, utilise Tab puis Entrée sur les quantités, les réponses ou les commandes + et −.

## Sauver le trésor

Le quiz comprend 160 questions dans dix thèmes. Le niveau augmente au fil des manches.

1. Vote pour l’un des deux thèmes en 15 secondes. La majorité décide. À égalité, la voix de l’hôte tranche si celui-ci a voté. Sinon, Genzō tire au sort.
2. Prends 12 secondes pour lire la question. L’hôte peut ouvrir les mises plus tôt.
3. Choisis une somme et touche une réponse. Tu peux aussi glisser l’or depuis la réserve ou une autre trappe. Le bouton moins reprend le montant sélectionné. « Tout » applique tout ce qui reste à l’endroit de départ.
4. Laisse au moins une trappe vide. Seul l’or de la bonne réponse revient dans la réserve. Les mises incorrectes et l’argent non placé sont perdus. L’hôte peut valider dès que tout l’or est placé.
5. Un coup parfait permet de passer directement à la question d’après la suivante. La finale est obligatoire. Une perte totale met fin à la partie.

| Questions | Choix | Temps pour miser | Bonus |
| --- | --- | --- | --- |
| 1 à 4 | 4 | 45 s | 10 s une fois dans ce groupe |
| 5 à 7 | 3 | 30 s | 10 s une fois dans ce groupe |
| 8 | 2 | Libre | Tout sur une seule réponse |

Le sceau du shōgun suit la plus grosse mise des quatre premières questions. Pour l’affecter à une autre trappe, touche le sceau sous cette réponse après y avoir misé. Conserve-le jusqu’à la cinquième question pour doubler le gain en finale. Un parcours sans faute peut rapporter 500 000 kōbans.

Le jeu s’inspire des [règles historiques du jeu télévisé](https://fr.wikipedia.org/wiki/Money_Drop#Principe_et_r%C3%A8gles) et de [la règle du saut de question](https://www.jeuxdujardin.fr/files/regles/money-drop-regles-du-jeu.pdf). L’univers, les textes et le présentateur sont originaux.

## Développement

Le projet utilise React, Vinext, Three.js, un Worker Cloudflare et D1. Avec Node.js 24 et npm, exécute ces commandes dans une copie neuve du dépôt.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_jittery_cammi.sql
npm run dev
```

Applique la migration une seule fois à chaque base locale neuve. Pour tester la synchronisation, ouvre le serveur de développement dans deux onglets indépendants.

```sh
node --test tests/*.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node tests/rooms.mjs http://127.0.0.1:5173
```

Le dernier test utilise le serveur local en marche. Adapte le port si nécessaire. Il ouvre un salon temporaire, simule six joueurs puis les déconnecte.

## Fonctionnement

- `lib/questions.ts` contient les questions, les choix et les explications. Le serveur réduit et mélange les choix. Le corrigé reste côté serveur jusqu’au verdict.
- `lib/game.ts` gère les chronomètres, le vote, les mises, les bonus et la finale. Le temps de référence vient du serveur.
- `app/api/game/route.ts` enregistre les parties et les présences. Le serveur vérifie la version du salon avant chaque écriture. Si deux joueurs misent en même temps, la deuxième action repart de la nouvelle répartition.
- `lib/client.ts` actualise les curseurs et la partie. Les préférences sont locales. Le jeton d’un joueur reste propre à sa session dans l’onglet. Le code d’invitation est distinct de ce jeton.
- `lib/coins.ts` réserve les identifiants des pièces en main et contrôle les dépôts. Une prise se libère au dépôt, à l’annulation, à la reconnexion, au départ, au gong ou après 7,2 secondes sans renouvellement.
- `app/scene/` construit le présentateur, l’armure, l’éventail, le paravent, les lanternes, les trappes et les pièces en géométrie 3D. Sur les appareils sans WebGL 2, le plateau utilise Canvas 2D et Genzō dispose de poses rendues à partir de son modèle. Les préférences de réduction des animations sont respectées.
- `lib/narrator.ts` joue les répliques par Web Audio. Les pauses et le débit dépendent du moment du jeu. La synthèse vocale du navigateur reste disponible pour les textes ajoutés et les voix de l’appareil.
- Le serveur garde temporairement les pseudos, les mises, les dernières positions des curseurs et l’état du salon. Quitter avec le dernier joueur supprime le salon. Les salons sans activité sortent de la liste en moins d’une minute, expirent après une heure et sont purgés lors des créations suivantes.

## Du dessin au personnage animé

Le [portrait de l’accueil](public/genzo.webp) a servi de modèle pour le visage de trois quarts, le sourcil relevé, la moustache et le chignon noué de rouge. Active la voix depuis l’accueil pour passer du dessin au personnage animé. En partie, Genzō reste sur scène même en mode silencieux.

Dans `app/scene/`, `complexion.ts` sculpte les traits et place les ombres et les rides sur la peau. `brush.ts` trace les hachures. `crown.ts`, `fibres.ts` et `mane.ts` construisent les mèches et les tresses. `expression.ts` anime les paupières, les iris et la bouche. `genzo.ts` coordonne les mouvements avec les répliques et les réactions de Genzō au résultat de la manche.

## Voix de Genzō

Les textes sont écrits à l’avance. Les 1 051 extraits comprennent les questions, les propositions, les explications, les annonces et les montants de la cagnotte. Le jeu récupère les pistes utiles à la manche. Il ne demande ni microphone ni clé de service vocal.

La voix française [Gilles medium](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/gilles/medium/MODEL_CARD) est synthétisée localement avec Piper au moment de la préparation. Les [données vocales sont répertoriées CC0 par Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md#voices-fine-tuned-from-rdh). Le dépôt contient les pistes MP3 et la partition des mouvements de bouche à 30 images par seconde. Le moteur de synthèse et son modèle sont uniquement nécessaires pour régénérer les pistes.

Pour modifier les répliques, mets à jour `lib/lines.ts`, `lib/game.ts` ou `lib/questions.ts`. Dans un environnement Python 3.13 séparé, télécharge [le modèle Gilles et son fichier de configuration](https://huggingface.co/rhasspy/piper-voices/tree/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/gilles/medium) dans un même dossier, puis adapte ces chemins.

```sh
python -m pip install -r scripts/voix/requirements.txt
python scripts/voix/preparer.py ../modeles/fr_FR-gilles-medium.onnx ../cache-voix
node --test tests/voice.test.mjs
```

Le script vérifie l’empreinte du modèle et ne recalcule que les répliques absentes du cache. Les tests contrôlent la couverture du catalogue, les positions en octets et les durées des mouvements.

## Crédits

[Three.js](public/Three-LICENSE.txt) fournit le moteur de rendu sous licence MIT. Les polices DM Sans et Alegreya sont hébergées avec leurs licences dans `public/`. Les [illustrations et leurs consignes de création](ILLUSTRATIONS.md) sont documentées séparément.
