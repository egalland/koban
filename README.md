# Kōban — Le quiz du shōgun

[Jouer à Kōban](https://koban.emmanuel-galland117.chatgpt.site)

Maître Genzō confie 250 000 kōbans à ton équipe. Tu peux aussi relever le défi en solo. La monnaie est fictive, sans achat ni gain réel.

## Entrer dans le dojo

- Clique sur ton pseudo pour le modifier. Tu peux jouer sans compte.
- Lance une partie en solo ou crée un salon pour deux à six joueurs. Les salons ouverts et verrouillés apparaissent à l’accueil. Les parties solo restent hors de l’annuaire.
- Partage le code à six caractères ou le lien d’invitation. L’accès à un salon verrouillé exige ce code. L’hôte peut changer le verrouillage en cours de partie.
- Chaque partenaire dispose de sa propre main. Son curseur coloré indique son nom et le montant qu’il transporte. La position reste relative à la trappe ou à la réserve, y compris si l’un joue sur ordinateur et l’autre sur téléphone.
- Active la voix depuis la barre supérieure. Dans les réglages, choisis « Genzō · vieux maître du dojo » pour l’entendre rire, toussoter et ponctuer ses phrases en japonais. Tu peux couper « Rires et réactions » tout en gardant la lecture des questions, régler le débit ou choisir une voix française de ton appareil. Le haut-parleur de la bulle relit la réplique. Le jeu reste intégralement lisible en silence.

Touche Genzō à l’accueil ou dans la salle d’attente pour le voir lancer sa pièce et la rattraper. Pendant le quiz, sa main suit les thèmes et les réponses dans l’ordre de lecture. Un trait doré souligne le choix qu’il prononce. Il réagit aussi au dépôt des pièces sur les trappes.

Dans les réglages de l’accueil, **Écouter un extrait** enchaîne deux thèmes, une question, les quatre propositions et le verdict. **Une mimique** permet de parcourir ses réactions, du grand rire à la petite toux suivie d’excuses. La lecture vocale est désactivée à la première visite.

## Ton palmarès

Le trophée de l’accueil ouvre **Mes scores**. Tu y retrouves tes victoires, tes kōbans cumulés, ton meilleur gain et le nombre de parties terminées. Tu peux aussi ouvrir le palmarès depuis le résultat d’une partie.

- Connecte-toi avec ChatGPT avant de commencer ou de rejoindre un salon pour retrouver tes résultats sur tes appareils.
- En invité, le navigateur conserve les résultats locaux séparément. Vider le stockage du site efface ces scores. Ils ne sont jamais importés dans un compte.
- Une finale gagnée rapporte une victoire et le trésor final entier à chaque participant, doublement du sceau compris. Une défaite compte comme une partie terminée et rapporte zéro. Jouer depuis deux onglets du même compte dans un salon ne double pas le gain. Rejoindre après la clôture des mises ne rapporte rien pour ce verdict.
- Les scores des comptes sont privés par défaut. Dans **Classement**, tu peux autoriser l’affichage de ton pseudo de jeu, de tes victoires et de tes gains. Tu peux ensuite retirer ton pseudo en gardant ton palmarès. Le tableau montre jusqu’à dix joueurs ayant au moins une victoire, départagés par les gains cumulés.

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
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_amused_doctor_strange.sql
npm run dev
```

Applique les migrations dans l’ordre et une seule fois par base locale. Si la première migration est déjà appliquée, exécute seulement celles qui manquent. Pour tester la synchronisation, ouvre le serveur de développement dans deux onglets indépendants.

```sh
node --test tests/*.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node tests/rooms.mjs http://127.0.0.1:5173
node tests/palmares.mjs http://127.0.0.1:5173
```

Les deux dernières commandes utilisent le serveur local en marche. Adapte le port si nécessaire. La première simule six joueurs. La seconde utilise le compte fictif du serveur de développement Sites pour vérifier la finale, le cumul, les arrivées tardives, les écritures concurrentes et la visibilité du classement. Elle modifie uniquement le palmarès de test local.

## Fonctionnement

- `lib/questions.ts` contient les questions, les choix et les explications. Le serveur réduit et mélange les choix. Le corrigé reste côté serveur jusqu’au verdict.
- `lib/game.ts` gère les chronomètres, le vote, les mises, les bonus et la finale. Le temps de référence vient du serveur.
- `app/api/game/route.ts` enregistre les parties et les présences. Le serveur vérifie la version du salon avant chaque écriture. Si deux joueurs misent en même temps, la deuxième action repart de la nouvelle répartition.
- `lib/scoring-server.ts` calcule le gain côté serveur. Un lot transactionnel enregistre le verdict et les résultats une seule fois pour chaque identifiant de compte distinct. Les chiffres envoyés par le navigateur ne peuvent pas alimenter le classement.
- `app/api/scores/route.ts` sert les totaux personnels et le classement volontaire. L’identifiant de compte reste côté serveur. La seule modification disponible dans cette route est la visibilité sous un pseudonyme choisi.
- `lib/client.ts` actualise les curseurs et la partie. Les préférences sont locales. Le jeton d’un joueur reste propre à sa session dans l’onglet. Le code d’invitation est distinct de ce jeton.
- `lib/coins.ts` réserve les identifiants des pièces en main et contrôle les dépôts. Une prise se libère au dépôt, à l’annulation, à la reconnexion, au départ, au gong ou après 7,2 secondes sans renouvellement.
- `app/scene/` construit le présentateur, les mains articulées, l’armure, le kōban gravé, le paravent, les lanternes, les trappes et les pièces en géométrie 3D. Sur les appareils sans WebGL 2, le plateau utilise Canvas 2D et Genzō utilise 55 poses rendues à partir de son modèle. Les préférences de réduction des animations sont respectées.
- `lib/narrator.ts` joue les répliques par Web Audio. `lib/tempo.ts` règle le débit par chevauchement de segments audio (WSOLA), ce qui préserve la hauteur de la voix. En cas de coupure, le lecteur retente le chargement avant de signaler une erreur. La voix de l’appareil s’utilise sur demande ou en l’absence de contexte Web Audio.
- Le serveur garde temporairement les pseudos, les mises, les dernières positions des curseurs et l’état du salon. Quitter avec le dernier joueur supprime le salon. Les salons sans activité sortent de la liste en moins d’une minute, expirent après une heure et sont purgés lors des créations suivantes.

## Du dessin au personnage animé

Le [portrait de l’accueil](public/genzo.webp) a servi de modèle pour le visage de trois quarts, le sourcil relevé, la moustache et le chignon noué de rouge. Le dessin reste visible pendant le chargement du portrait 3D. Genzō s’anime dès l’accueil, même en mode silencieux. Sans WebGL 2, une planche de 35 images restitue le lancer et la main qui pointe en complément des 20 poses de parole et de réaction. La réduction des animations désactive le lancer et les gestes d’ambiance.

Dans `app/scene/`, `complexion.ts` sculpte les traits et place les ombres et les rides sur la peau. `brush.ts` trace les hachures. `crown.ts`, `fibres.ts` et `mane.ts` construisent les mèches et les tresses. `expression.ts` anime les paupières, les iris et la bouche. `genzo.ts` coordonne les mouvements avec les répliques et les réactions de Genzō au résultat de la manche.

`yoroi.ts`, `pigments.ts` et `odoshi.ts` posent les lames d’armure indigo, les motifs de la robe, les bordures, les tresses et les glands rouges. `hand.ts` et `engraving.ts` donnent du relief aux deux mains et à la pièce pincée entre le pouce et l’index. Le revers du kōban porte un chrysanthème, visible quand la pièce tourne en l’air. Genzō ferme les yeux et porte sa main libre à sa bouche quand il tousse.

`lib/gesture.ts` coordonne le regard, l’élan du poignet, le vol de la pièce et le mouvement des doigts à la réception. La main libre suit les choix dans leur ordre à l’écran et les piles qui viennent de recevoir une mise. Le plateau lui transmet la bonne réponse seulement au verdict. `drape.ts` répartit le mouvement du vent et l’inertie des gestes le long des cheveux, de la moustache, de la barbe, des rubans et des manches.

## Voix de Genzō

Les dialogues sont écrits à l’avance. Les 101 petites phrases de `lib/repliques.ts` varient selon le mode de jeu, l’épreuve, la mise et le résultat. Tous les joueurs d’un salon entendent la même réplique avec leurs propres préférences de lecture. Le jeu récupère seulement les pistes utiles à la manche. Il ne demande ni microphone ni clé de service vocal.

Sur les 1 146 extraits, 1 136 utilisent la voix créée avec Sound pour ce personnage fictif. Elle couvre les annonces, les 160 questions, les 602 propositions distinctes, les explications, les répliques, les 75 montants et les réactions. Les dix noms de thèmes gardent leurs enregistrements Piper antérieurs, retravaillés en timbre, en durée et en niveau. Une légère différence peut rester audible sur ces mots.

Les fichiers de `public/voix/` regroupent les prises par usage. La partition `partition.json` associe à chaque texte ses positions en octets, ses poses de bouche et ses niveaux d’intensité à 30 images par seconde. Le minutage des 33 prises de `maitre.mp3`, dont les 12 réactions facultatives, figure aussi dans `scripts/voix/maitre.json`. Les mouvements suivent l’horloge de Web Audio. Au débit normal, chaque question avec ses quatre propositions et les pauses tient dans les 12 secondes de réflexion. Un débit plus lent peut prolonger la lecture au début des mises sans ralentir la partie des autres joueurs.

Les anciens enregistrements utilisent la voix française [Gilles medium](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/gilles/medium/MODEL_CARD) de Piper. Les [données vocales sont répertoriées CC0 par Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md#voices-fine-tuned-from-rdh). Les pistes MP3 sont livrées prêtes à jouer. Pour réorganiser les textes existants dans les fichiers, exécute `python scripts/voix/preparer.py` sans modèle. Le script réutilise le son et les poses déjà montés, même si une question change de bloc.

Pour modifier les répliques, mets à jour `lib/lines.ts`, `lib/repliques.ts` ou `lib/questions.ts`. Pour prévisualiser une phrase inédite avec Piper dans un environnement Python 3.13 séparé, télécharge [le modèle Gilles et son fichier de configuration](https://huggingface.co/rhasspy/piper-voices/tree/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/gilles/medium) dans un même dossier, puis adapte ces chemins.

```sh
python -m pip install -r scripts/voix/requirements.txt
python scripts/voix/preparer.py ../modeles/fr_FR-gilles-medium.onnx ../cache-voix
node --test tests/voice.test.mjs
```

Le script vérifie l’empreinte du modèle et ne synthétise que les textes manquants. Ces nouvelles pistes de travail ont le timbre de Piper. Conserve les MP3 et leur partition dans le dépôt pour préserver le doublage de Genzō. Les tests contrôlent le catalogue, les positions en octets, le temps de lecture, les poses de bouche, les courbes d’intensité et l’ordre des gestes.

## Crédits

[Three.js](public/Three-LICENSE.txt) fournit le moteur de rendu sous licence MIT. Les polices DM Sans et Alegreya sont hébergées avec leurs licences dans `public/`. Les [illustrations et leurs consignes de création](ILLUSTRATIONS.md) sont documentées séparément.
