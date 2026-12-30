---
title: Un abend, et après ?
description: Lire un code, choisir le bon dump, tendre un piège à une panne qui ne revient pas sur commande.
head:
  - tag: title
    content: "Diagnostic z/OS : abend, dump, IPCS et SLIP | Mainframe côté système"
---

`S0C7` : tu sais quoi faire, tu cherches un champ numérique mal rempli. `S522` ou `S306`, c'est moins évident. Et quand c'est un composant de z/OS qui tombe, il n'y a plus de source COBOL à relire.

La démarche reste pourtant la même : partir des indices les moins chers, et n'ouvrir un dump que si nécessaire.

## Le code te dit chez qui chercher

Un abend `Sxxx` est émis par le système. Un abend `Unnnn` est choisi par un programme ou un produit : son sens est dans la documentation de ce produit.

| Code | Ce qui s'est passé | Première piste |
|---|---|---|
| `S0C4` | accès à une zone de mémoire interdite | indice de tableau hors limites, paramètre absent |
| `S0C7` | donnée invalide dans un calcul décimal | champ non initialisé, fichier décalé |
| `S806` | programme introuvable | `STEPLIB`, nom du module |
| `S306` | programme trouvé, mais chargement refusé | bibliothèque non autorisée APF, droit RACF |
| `S322` | temps processeur dépassé | boucle, ou `TIME` trop court |
| `S522` | attente trop longue | tout le step attendait un événement |
| `S722` | trop de lignes en sortie | `DISPLAY` dans une boucle |
| `S822` | mémoire demandée impossible à obtenir au départ | `REGION` |
| `S913` | ouverture de fichier refusée | message `ICH408I`, voir [Lire un refus RACF](/comprendre/racf/) |

`S322` et `S522` sont faciles à confondre. Dans le premier cas, le programme travaillait trop. Dans le second, il ne faisait rien.

:::tip[Le code ne suffit pas]
Beaucoup de codes sont accompagnés d'un **code raison** et d'un message dans la log du job. `S306`, par exemple, a de nombreux codes raison, dont les causes n'ont parfois aucun rapport entre elles. Cherche le message avant de chercher le code.
:::

## Lire dans l'ordre du temps

Le dernier message est le plus visible, mais il décrit souvent une conséquence. La cause est plus haut.

- La **log du job** raconte l'histoire vue du job.
- Le **SYSLOG** raconte celle du système : messages de console et commandes. L'**OPERLOG** peut réunir les messages de plusieurs systèmes d'un sysplex.
- Le **LOGREC** enregistre les erreurs matérielles et certaines erreurs logicielles.

Remonte jusqu'au **premier** message anormal. Puis pose la question la plus rentable du métier : **qu'est-ce qui a changé depuis la dernière fois où ça marchait ?**

## Le dump, une photo de la mémoire

Quand les messages ne suffisent pas, il faut voir l'état de la mémoire à l'instant de la panne. Il existe trois familles de dumps.

### Celui de ton programme

Il est demandé par une carte DD de ton JCL :

| DD | Contenu | Lecture |
|---|---|---|
| `SYSUDUMP` | la zone du programme, le plus court | directement lisible |
| `SYSABEND` | davantage de zones système | directement lisible |
| `SYSMDUMP` | non formaté | avec **IPCS** |

Sans l'une de ces cartes, le système ignore la demande de dump.

### Celui d'un composant du système

Un **SVC dump** est le plus souvent demandé par un composant de z/OS qui rencontre une erreur, alors que le système continue de tourner. Un opérateur peut aussi en demander un. Il se lit avec IPCS.

### Celui du dernier recours

Si z/OS est figé, il ne peut plus se photographier lui-même. On démarre alors, à sa place, un petit programme autonome qui copie la mémoire : c'est le **stand-alone dump**. Il se prend **avant** de relancer le système, sinon les preuves disparaissent.

C'est une décision difficile : la production est arrêtée, et on demande encore quelques minutes. Sans ce dump, pourtant, la panne risque de rester inexpliquée, et de revenir.

## IPCS, le lecteur de dumps

Un dump brut, c'est de l'hexadécimal. **IPCS** (*Interactive Problem Control System*) connaît la structure des blocs de contrôle de z/OS et les présente avec leurs noms.

Les premières questions sont toujours les mêmes : quel programme s'exécutait, quelle instruction a échoué, et qui l'avait appelé ?

## Le piège SLIP

Certaines pannes surviennent une fois par mois, à 3 h du matin. Impossible de les reproduire.

Une commande **SLIP** pose un piège : « si tel événement se produit, fais ceci ». Par exemple :

```text
SLIP SET,COMP=0C4,JOBNAME=CLIENT01,A=SVCD,END
```

| Morceau | Sens |
|---|---|
| `COMP=0C4` | l'abend à surveiller |
| `JOBNAME=CLIENT01` | seulement pour ce job |
| `A=SVCD` | l'action : prendre un SVC dump |

C'est un point d'arrêt conditionnel, posé sur le système.

:::caution
C'est une commande d'opérateur, réservée à l'équipe système. Un piège mal ciblé peut se déclencher en rafale ou ralentir la machine.
:::

## La démarche complète

```text
1. Messages     le premier anormal, pas le dernier
2. Code         abend + code raison
3. Changement   qu'est-ce qui est différent d'hier ?
4. Dump         si les messages ne suffisent pas
5. SLIP         si la panne est rare et qu'il n'y a pas de dump
6. Correction   chez toi, dans un paramètre, ou chez l'éditeur
```

Si le défaut est dans z/OS, le support IBM peut le reconnaître dans un **APAR**, puis livrer un **PTF**. La suite est dans [SMP/E expliqué avec Windows Update](/comprendre/smpe/).

## Bien transmettre un incident

Avant d'appeler l'équipe système, réunis :

- le nom et le **numéro** du job, l'heure exacte et le nom du système ;
- le code abend, le code raison et le premier message anormal, copiés en entier ;
- la date de la dernière exécution correcte, et ce qui a changé depuis ;
- les sorties du job, conservées et non purgées.

Évite de relancer « pour voir » avant d'avoir sauvegardé ces éléments.

## À observer toi-même

Reprends la sortie d'un de tes jobs qui a échoué, et couvre la fin de la log. Lis depuis le début, et arrête-toi au premier message anormal. Est-ce celui que tu aurais cité spontanément ?

## À retenir

1. Le premier message anormal compte plus que le dernier.
2. Un code abend se lit avec son code raison.
3. Le dump photographie la panne, et le SLIP attend la prochaine.

## Sources

- [z/OS MVS System Codes (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieah700_v3r1.pdf)
- [z/OS MVS Diagnosis: Tools and Service Aids (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieav100_v3r1.pdf)
- [Les dumps, notions de base, IBM](https://www.ibm.com/docs/en/zos-basic-skills?topic=determination-dumps)
