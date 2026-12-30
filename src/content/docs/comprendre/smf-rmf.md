---
title: « Le système est lent » n'est pas une mesure
description: SMF enregistre ce que chaque travail a consommé, RMF montre ce qu'il attendait. Comment passer d'une impression à des chiffres.
head:
  - tag: title
    content: "SMF et RMF : mesurer les performances z/OS | Mainframe côté système"
---

Le batch de cette nuit a duré une heure au lieu de vingt minutes. Il est 9 h, il est terminé, et on te demande pourquoi. Il n'y a plus rien à regarder à l'écran.

Il reste pourtant des traces : z/OS a noté ce que le job a consommé.

## Le problème : le passé ne se rejoue pas

SDSF montre le présent. Pour comprendre une lenteur passée, il faut que quelqu'un ait pris des notes **avant** de savoir qu'elles serviraient. Deux composants s'en chargent :

| | SMF | RMF |
|---|---|---|
| Question | qui a consommé quoi ? | qu'est-ce qui faisait attendre ? |
| Point de vue | surtout chaque travail | le système et ses ressources |
| Équivalent | le relevé de compte | la caméra du carrefour |

La frontière n'est pas étanche : RMF confie une partie de ses mesures à SMF, qui les conserve.

## SMF, le journal commun

**SMF** (*System Management Facilities*) reçoit des **enregistrements** envoyés par z/OS et par les produits. Chacun porte un numéro, son **type** :

| Type | Écrit par | Contenu |
|---|---|---|
| **30** | z/OS | consommation des jobs, sessions TSO et tâches démarrées |
| **14** et **15** | z/OS | fichiers non-VSAM lus (14) ou écrits (15) |
| **70** à **79** | RMF | processeur, mémoire, disques, service classes |
| **80** | RACF | événements de sécurité |
| **100** à **102** | Db2 | statistiques, comptabilité, performance |
| **110** | CICS | transactions et statistiques |

Les mêmes données servent donc à plusieurs métiers : performance, facturation interne, audit de sécurité, prévision de capacité.

Le membre `SMFPRMxx` de la PARMLIB choisit les types à garder et l'endroit où les écrire. Un type exclu n'est pas enregistré, et on ne le récupère pas après coup.

### Le type 30 raconte la vie de ton job

```text
début du job           sous-type 1
   │
   ├─ intervalle       sous-type 2
   ├─ intervalle       sous-type 2
   │
fin d'une étape        3 puis 4
   │
fin du job             sous-type 5
```

- Le **4** donne le total de l'étape, le **5** celui du job.
- Le **2** donne la consommation d'un intervalle, le **3** celle du dernier morceau. Ils n'existent que si le site a demandé ces relevés réguliers.

Pourquoi des intervalles ? Une région CICS peut tourner des semaines. Sans eux, il faudrait attendre son arrêt pour connaître sa consommation, et une panne du système ferait tout perdre.

### Où vont les enregistrements

SMF les garde d'abord en mémoire, puis les écrit de l'une de ces deux façons :

- dans des **fichiers SMF**, souvent nommés `SYS1.MANx`. Quand l'un est plein, SMF passe au suivant ; il faut alors vider le premier avec le programme `IFASMFDP` ;
- dans des **log streams**, que l'on extrait avec `IFASMFDL`.

:::caution[Si personne ne vide]
Quand tous les fichiers sont pleins, les enregistrements s'accumulent en mémoire. Une fois cette mémoire remplie, les suivants sont perdus. Un site peut aussi choisir l'inverse avec `NOBUFFS(HALT)` : mettre le système en attente plutôt que perdre une trace.
:::

## RMF, trois façons de regarder

**RMF** (*Resource Measurement Facility*) mesure le processeur, la mémoire, les disques et les objectifs [WLM](/comprendre/wlm/). C'est une fonction optionnelle de z/OS : ton site peut ne pas l'avoir, ou utiliser un produit équivalent.

| Moniteur | Il répond à | Usage |
|---|---|---|
| **I** | « comment était la nuit ? » | mesures longues, par intervalle |
| **II** | « que se passe-t-il maintenant ? » | un instantané |
| **III** | « qui attend quoi ? » | l'analyse des délais, récents ou en cours |

Le **Postprocessor** transforme les mesures conservées en rapports. L'un des plus utiles est *Workload Activity* : pour chaque service class, il compare l'objectif au résultat et donne le PI.

:::note[Attention à la moyenne]
Un processeur à 60 % en moyenne sur trente minutes peut avoir été saturé pendant dix. Plus l'intervalle est long, plus il lisse les pics.
:::

## L'enquête du matin

Reprenons le job de cette nuit. On compare deux enregistrements de type 30, celui d'une nuit normale et le nouveau. Les chiffres sont fictifs :

| | Nuit normale | Cette nuit |
|---|---|---|
| Durée | 20 min | 60 min |
| Temps CPU | 4 min | 4 min |
| Entrées-sorties (EXCP) | 300 000 | 300 000 |

Le CPU et les entrées-sorties n'ont pas bougé. Le programme a donc fait à peu près **le même travail**. Les quarante minutes de plus sont de l'**attente**.

Relire le code COBOL a peu de chances d'aider. Il faut chercher ce qui le faisait attendre, et c'est la question de RMF.

| Ce qui augmente avec la durée | Piste à suivre |
|---|---|
| rien d'autre | attente : processeur saturé, disque lent, fichier ou verrou tenu par un autre |
| le **CPU** | plus de données, programme modifié, chemin d'accès Db2 moins bon |
| les **EXCP** | plus de données, buffers réduits, fichier relu plusieurs fois |

Ce tableau donne une direction, pas une preuve. Un job qui passe par Db2, par exemple, ne montre pas toutes ses lectures dans ses propres EXCP : il faut aussi regarder le type 101.

## À observer toi-même

**Dans la sortie d'un de tes jobs.** Ouvre-le dans SDSF avec `?`, puis choisis `JESYSMSG`. Cherche :

```text
FIND IEF032I
```

Ce message résume chaque étape : son heure de début, son heure de fin et son temps CPU. `IEF033I` fait de même pour le job entier. Compare la durée au temps CPU : pour un programme simple, la différence est du temps passé à attendre.

**L'état de SMF**, si tu as le droit d'émettre des commandes système :

```text
/D SMF
```

La réponse indique où SMF écrit et à quel point c'est rempli.

**RMF**, s'il est installé et que tu y as accès :

```text
TSO RMF
```

Choisis `Monitor III`, puis le rapport `SYSINFO` : c'est la vue d'ensemble. `DELAY` montre ensuite qui attend, et pourquoi.

## Signaler une lenteur à l'équipe système

« C'est lent » ne permet pas de chercher. Donne plutôt :

1. le nom et le numéro du job, ou la transaction ;
2. l'heure exacte de début et de fin ;
3. une exécution normale à comparer, avec sa date ;
4. ce qui a changé entre les deux : volume, programme, `REBIND`.

L'heure exacte compte le plus : elle désigne les intervalles à examiner.

## À retenir

1. SMF garde ce qui a été consommé, RMF aide à voir ce qui faisait attendre.
2. Même CPU, mêmes entrées-sorties, durée plus longue : le job a attendu.
3. Une mesure n'a de sens que comparée à une exécution normale.

## Sources

- [z/OS MVS System Management Facilities (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieag200_v3r1.pdf)
- [z/OS RMF User's Guide (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/erbru00_v3r2.pdf)
- [z/OS RMF Report Analysis (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/erbb500_v3r1.pdf)
- [z/OS MVS System Messages, volume 8, dont IEF032I (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieam800_v3r1.pdf)
