---
title: Le premier trouvé gagne
description: Une manipulation de dix minutes avec ISRDDN pour voir comment z/OS choisit entre plusieurs versions d'un même membre.
head:
  - tag: title
    content: "ISRDDN et STEPLIB : l'ordre de recherche z/OS | Mainframe côté système"
---

**Durée :** 10 minutes. **Accès requis :** ISPF. Tout est en lecture seule, et aucun job n'est soumis.

## L'idée

Tu as déjà placé ta bibliothèque de test devant celle de production dans un `STEPLIB` :

```text
//STEPLIB  DD DISP=SHR,DSN=TEST.LOADLIB
//         DD DISP=SHR,DSN=PROD.LOADLIB
```

z/OS cherche de haut en bas et **s'arrête au premier trouvé**. Cette règle ne sert pas qu'aux programmes. Le système entier est paramétré ainsi.

## Manip 1 : ouvre la liste de tes allocations

Sur la ligne de commande ISPF :

```text
TSO ISRDDN
```

Chaque DD de ta session apparaît avec ses bibliothèques, dans l'ordre de recherche. Repère `ISPPLIB`, qui contient les panneaux ISPF.

## Manip 2 : cherche un membre partout

Dans ISRDDN, tape :

```text
MEMBER ISR@PRIM
```

`ISR@PRIM` est le panneau du menu principal d'ISPF. ISRDDN signale toutes les bibliothèques qui le contiennent. S'il y en a plusieurs sous `ISPPLIB`, celle du haut est utilisée.

C'est ainsi qu'un site ajoute ses propres options au menu : il place son panneau devant celui d'IBM, sans modifier l'original.

`RESET` efface les résultats de la recherche.

## Manip 3 : regarde les listes du système

Toujours dans ISRDDN, tape l'une après l'autre :

```text
PARMLIB
LINKLIST
```

Chaque commande ajoute à l'écran une liste du système, comme si c'était un DD de ta session :

- **PARMLIB** : les bibliothèques de paramètres, lues pendant [l'IPL](/comprendre/ipl/) ;
- **LINKLIST** : les bibliothèques où z/OS cherche un programme sans `STEPLIB`.

Retape la même commande pour retirer la liste. Quitte avec `F3`.

## Le chemin d'un programme

Pour `EXEC PGM=MONPROG`, z/OS cherche, en simplifiant, dans cet ordre :

1. le `STEPLIB` de l'étape, ou à défaut le `JOBLIB` ;
2. la **LPA**, des programmes chargés en mémoire commune ;
3. le **LNKLST**.

`STEPLIB` et `JOBLIB` ne se cumulent pas : si l'étape a un `STEPLIB`, son `JOBLIB` est ignoré.

## Le déclic

Placer une version devant une autre permet de **modifier sans toucher à l'original**. Le sysprog s'en sert pour les paramètres, les procédures et les panneaux. Quand IBM livre une mise à jour de l'original, la version du site n'est pas écrasée.

Le revers est un classique du dépannage : tu corriges un membre, et rien ne change. Une **copie oubliée**, placée plus haut, est encore utilisée.

## Pour aller plus loin

Ton programme est dans `PROD.LOADLIB`, déclarée en `JOBLIB`. Un collègue ajoute à ton étape un `STEPLIB` qui contient seulement `OUTILS.LOADLIB`. Que se passe-t-il ?

<details>
<summary>Réponse</summary>

Le `JOBLIB` est ignoré pour cette étape. z/OS cherche dans `OUTILS.LOADLIB`, puis dans la LPA et le LNKLST. Si ton programme n'y est pas, l'étape se termine en `S806`, alors que rien n'a changé dans `PROD.LOADLIB`.

</details>

## Sources

- [z/OS MVS Initialization and Tuning Guide (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/ieae100_v3r2.pdf)
- [z/OS ISPF User's Guide, volume I (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/f54ug00_v3r1.pdf)
- [Présentation d'ISRDDN, IBM (PDF)](https://public.dhe.ibm.com/eserver/zseries/zos/racf/pdf/nyrug_2013_10_isrddn.pdf)
