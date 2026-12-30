---
title: Qui passe en premier ?
description: WLM ne distribue pas des priorités fixes. Il poursuit des objectifs, et choisit qui sacrifier quand la machine sature.
head:
  - tag: title
    content: "WLM z/OS : service class, vélocité et importance | Mainframe côté système"
---

Il est 9 h. Les conseillers ouvrent leurs écrans CICS, un batch en retard tourne encore, et tu lances une compilation. Tout le monde veut le processeur en même temps. Qui l'obtient ?

C'est **WLM** (*Workload Manager*) qui arbitre.

## Le problème : une priorité fixe vieillit mal

On pourrait donner un numéro à chaque travail : CICS à 200, le batch à 100. Cela pose deux problèmes :

- si CICS répond déjà très vite, lui donner encore plus de processeur ne sert à personne ;
- si le batch de paie doit finir avant 10 h, rien dans son numéro ne le dit.

WLM change la question. On ne lui dit pas **quelle priorité donner**, mais **quel résultat obtenir**. Il observe, compare et ajuste, un peu comme un thermostat.

## Trois sortes d'objectifs

L'objectif est fixé dans une **service class**, qui regroupe des travaux de même nature.

| Objectif | Ce qu'on demande | Pour quoi |
|---|---|---|
| **Temps de réponse** | « 90 % des transactions en moins de 0,5 seconde » | CICS, TSO, travaux courts et nombreux |
| **Vélocité** | « ne pas trop attendre quand il y a du travail à faire » | batch long, tâches démarrées |
| **Discrétionnaire** | rien de précis : il prend ce qui reste | travaux sans urgence |

### La vélocité, en une division

WLM regarde régulièrement où en est chaque travail : est-ce qu'il **utilise** une ressource, ou est-ce qu'il l'**attend** ?

```text
                    observations « j'utilise »
vélocité = 100 × ───────────────────────────────────────
                 « j'utilise » + « j'attends »
```

Un job vu 30 fois en train d'utiliser et 70 fois en train d'attendre a une vélocité de 30.

Une vélocité de 30 ne veut donc pas dire « 30 % du processeur ». Elle mesure l'attente, pas la consommation.

## L'importance ne sert que quand ça va mal

Chaque objectif porte une **importance**, de 1 (la plus haute) à 5 (la plus basse).

On la prend souvent pour une priorité. Ce n'en est pas une : elle n'intervient que si un objectif **n'est pas atteint**. Elle dit alors qui doit recevoir des ressources, et qui doit en céder.

Pour savoir si un objectif est atteint, on utilise le **performance index**, ou PI :

| PI | Lecture |
|---|---|
| inférieur à 1 | objectif dépassé |
| égal à 1 | objectif tout juste atteint |
| supérieur à 1 | objectif manqué |

Exemple : l'objectif est de 0,5 seconde et le temps mesuré de 1 seconde. Le PI vaut 2. Cette mesure commune permet de comparer un temps de réponse et une vélocité.

:::note[La surprise]
Une transaction CICS d'importance 1 qui tient largement son objectif peut laisser des ressources à un batch d'importance 3 qui n'atteint pas le sien.
:::

## Les périodes : pourquoi ta commande ralentit

Une service class peut être découpée en **périodes**. Un travail commence dans la première. Quand il a consommé une certaine quantité de ressources, il passe à la suivante, avec un objectif moins ambitieux.

```text
Période 1   objectif rapide, importance 2      les commandes courtes finissent ici
   │  quantité de ressources consommée
   ▼
Période 2   objectif plus lent, importance 3
   │
   ▼
Période 3   discrétionnaire                    la recherche sur toute une bibliothèque
```

Tu l'as sans doute déjà ressenti sous TSO : une commande courte répond aussitôt, une recherche énorme traîne. Personne ne t'a puni. Ta demande a changé de période, pour laisser passer les demandes courtes des autres.

## Qui choisit ta service class ?

Pas toi, en général. Des **règles de classification** le font à ta place, selon le type de travail : nom du job, classe, utilisateur, transaction CICS…

Un travail qu'aucune règle ne couvre peut tomber dans `SYSOTHER`, dont l'objectif est discrétionnaire. Une application mise en production sans prévenir l'équipe système peut donc être lente sans que son code soit en cause.

## Et la file d'attente des jobs ?

Dans [La vie d'un job](/comprendre/vie-d-un-job/), un job attend un initiator libre. Selon la classe de job, ces initiators sont gérés :

- par **JES2**, avec un nombre fixé par l'équipe système ;
- par **WLM**, qui en démarre ou en arrête selon les objectifs.

Dans le second cas, l'attente d'un initiator compte dans la vélocité du job.

## À observer toi-même

Dans SDSF, ouvre le panneau `DA`, qui liste les address spaces actifs. Limite l'affichage à ton travail avec `PREFIX` et `OWNER`, puis va vers la droite jusqu'à ces colonnes :

- `SrvClass` : la service class ;
- `SP` : la période en cours.

Lance ensuite une commande TSO un peu longue depuis une autre session, et regarde si `SP` change.

:::caution
Si tes droits le permettent, écrire dans la colonne `SrvClass` envoie une vraie commande au système. Contente-toi de lire.
:::

## Demander un changement à l'équipe système

« Mon job est lent, montez sa priorité » ne donne aucune prise. Ces questions en donnent :

1. Dans quelle service class est-il ? Est-ce celle prévue ?
2. L'objectif de cette classe est-il atteint à cette heure-là ? [RMF](/comprendre/smf-rmf/) donne la réponse.
3. Qu'attend le job : le processeur, le disque, un initiator, un fichier tenu par un autre job ?

Si le job attend un fichier tenu par un autre, un meilleur objectif ne libérera pas ce fichier.

## À retenir

1. WLM poursuit des objectifs au lieu d'appliquer des priorités fixes.
2. L'importance ne joue que lorsqu'un objectif est manqué.
3. La vélocité mesure l'attente, pas la quantité de processeur.

## Sources

- [z/OS MVS Planning: Workload Management (PDF)](https://www.ibm.com/docs/en/SSLTBW_2.4.0/pdf/ieaw100_v2r4.pdf)
- [Les service classes, IBM](https://www.ibm.com/docs/en/zos/3.1.0?topic=tabs-service-classes)
- [z/OS SDSF Operation and Customization (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/isfa500_v3r1.pdf)
