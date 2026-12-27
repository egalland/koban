# Kōban — Le quiz du shōgun

[Jouer à Kōban](https://koban.emmanuel-galland117.chatgpt.site)

Maître Genzō confie 250 000 kōbans à ton équipe. Tu peux aussi relever le défi en solo. La monnaie est fictive, sans achat ni gain réel.

## Entrer dans le dojo

- Clique sur ton pseudo pour le modifier. Tu peux jouer sans compte.
- Lance une partie en solo ou crée un salon pour deux à six joueurs. Les salons ouverts et verrouillés apparaissent à l’accueil. Les parties solo restent hors de l’annuaire.
- Partage le code à six caractères ou le lien d’invitation. L’accès à un salon verrouillé exige ce code. L’hôte peut changer le verrouillage en cours de partie.
- Les mises et les curseurs sont partagés. Chaque curseur se positionne par rapport à la trappe qu’il désigne. Les autres joueurs peuvent utiliser un téléphone ou une fenêtre de taille différente.
- Active la voix depuis la barre supérieure. La roue dentée donne accès au débit et aux voix françaises que propose ton appareil. Le haut-parleur de la bulle relit la réplique. Le jeu reste intégralement lisible en silence.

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

Le projet utilise React, Vinext, un Worker Cloudflare et D1. Avec Node.js 24 et npm, exécute ces commandes dans une copie neuve du dépôt.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_jittery_cammi.sql
npm run dev
```

Applique la migration une seule fois à chaque base locale neuve. Pour tester la synchronisation, ouvre le serveur de développement dans deux onglets indépendants.

```sh
node --test tests/game.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node tests/rooms.mjs http://127.0.0.1:5173
```

Le dernier test utilise le serveur local en marche. Adapte le port si nécessaire. Il ouvre un salon temporaire, simule six joueurs puis les déconnecte.

## Fonctionnement

- `lib/questions.ts` contient les questions, les choix et les explications. Le serveur réduit et mélange les choix. Le corrigé reste côté serveur jusqu’au verdict.
- `lib/game.ts` gère les chronomètres, le vote, les mises, les bonus et la finale. Le temps de référence vient du serveur.
- `app/api/game/route.ts` enregistre les parties et les présences. Le serveur vérifie la version du salon avant chaque écriture. Si deux joueurs misent en même temps, la deuxième action repart de la nouvelle répartition.
- `lib/client.ts` actualise les curseurs et la partie. Les préférences sont locales. Le jeton d’un joueur reste propre à sa session dans l’onglet. Le code d’invitation est distinct de ce jeton.
- `lib/narrator.ts` lit les répliques et les choix via la synthèse vocale du navigateur. Les pauses, le débit et l’intonation varient suivant la phase. Aucune génération de texte en cours de partie.
- Le serveur garde temporairement les pseudos, les mises, les dernières positions des curseurs et l’état du salon. Quitter avec le dernier joueur supprime le salon. Les salons sans activité sortent de la liste en moins d’une minute, expirent après une heure et sont purgés lors des créations suivantes.

Les polices DM Sans et Alegreya sont hébergées avec leurs licences dans `public/`. Les [illustrations et leurs consignes de création](ILLUSTRATIONS.md) sont documentées séparément.
