---
title: Le coupable est deux lignes plus haut
description: Provoque une panne sans danger, puis mène l'enquête sur un S306 en remontant la log jusqu'au premier message anormal.
head:
  - tag: title
    content: "Abend S306 et S806 : lire la log d'un job z/OS | Mainframe côté système"
---

**Durée :** 15 minutes. **Accès requis :** SDSF, et le droit de soumettre un petit job. Le job proposé échoue exprès et ne touche à aucune donnée. La manip 3 se fait sans aucun accès.

## L'idée

Quand un job échoue, l'œil va au code abend. C'est le message le plus visible, et souvent le moins utile : il dit **ce qui s'est arrêté**, pas **pourquoi**.

La cause est presque toujours au-dessus.

## Manip 1 : provoque une panne

Soumets ce job, après avoir adapté la carte `JOB` aux règles de ton site :

```text
//ENQUETE  JOB (COMPTE),'ENQUETE',CLASS=A,MSGCLASS=H
//PANNE    EXEC PGM=NEXISTE
```

Le programme `NEXISTE` n'existe pas. L'étape va donc échouer.

:::note
Sur un système partagé, vérifie d'abord que les essais personnels sont permis. Un seul job suffit.
:::

## Manip 2 : lis la log à l'envers

Dans SDSF, ouvre le panneau `ST` et tape `?` devant ton job, puis `S` devant `JESMSGLG`. Tu devrais trouver deux messages qui ressemblent à ceci :

```text
CSV003I REQUESTED MODULE NEXISTE  NOT FOUND
CSV028I ABEND806-04  JOBNAME=ENQUETE  STEPNAME=PANNE
```

Lis d'abord le second. `CSV028I` donne le code abend, puis un tiret et le **code raison** : `806-04`.

Il ne donne pas la cause. La documentation d'IBM le dit elle-même : ce message **en suit toujours un autre**, qui décrit l'erreur. Ici, `CSV003I` nomme le module introuvable.

## Manip 3 : l'enquête

Un utilisateur tape une commande TSO. Elle s'arrête en `S306`. Voici un exemple fictif de ce qu'on trouve dans la log de sa session :

```text
10.14.02 ICH408I USER(DEV01) GROUP(DEVCOB)
           OUTILX   CL(PROGRAM )
           INSUFFICIENT ACCESS AUTHORITY
           ACCESS INTENT(READ)
           ACCESS ALLOWED(NONE)
10.14.02 CSV025I PROGRAM CONTROLLED MODULE
           OUTILX NOT ACCESSED,
           USER UNAUTHORIZED
10.14.02 CSV028I ABEND306-30
           JOBNAME=DEV01 STEPNAME=TSOPROC
10.14.04 IEA995I SYMPTOM DUMP OUTPUT
           SYSTEM COMPLETION CODE=306
           REASON CODE=00000030
```

### La fausse piste

Beaucoup de sysprogs connaissent `S306` pour une raison : un programme autorisé APF qui charge un module depuis une bibliothèque non autorisée. L'explication vient tout de suite, et elle semble solide. On part donc vérifier le `STEPLIB`, puis la liste APF.

Ici, on perdrait une heure. Tout y est correct.

### La bonne lecture

Avant d'ouvrir les réponses, cherche toi-même :

1. Quel est le code raison ?
2. Quel est le **premier** message anormal ?
3. À qui faut-il s'adresser ?

<details>
<summary>Réponses</summary>

1. Le code raison est `30`. La piste APF correspond à `0C`. Le code abend est le même, mais la cause est différente.
2. Le premier message est `ICH408I`. C'est un [refus RACF](/comprendre/racf/) : l'utilisateur demandait `READ` et n'a rien.
3. À l'équipe sécurité. Le programme fonctionne et la session est correcte.

</details>

### L'indice à ne pas manquer

`CL(PROGRAM )` est inhabituel : on s'attend à voir `CL(DATASET )`. RACF ne protège pas ici un fichier, mais un **programme**. Un utilisateur peut donc être refusé même si le `STEPLIB` est bon.

Ce n'est pas forcément une erreur. Un site peut réserver certaines commandes à certains groupes.

## La méthode, en quatre gestes

```text
1. Note l'heure de l'abend
2. Lis le code ET le code raison
3. Remonte, message par message
4. Arrête-toi au premier anormal
```

Dans SDSF, `FIND` t'aide à trouver le point de départ. `PREV` cherche vers le haut :

```text
FIND ABEND
FIND ICH408I PREV
```

## Le déclic

**Chercher un message précis, c'est déjà avoir choisi une réponse.** Si tu cherches le message de ton hypothèse et que SDSF ne le trouve pas, ne conclus pas que la log est vide. C'est peut-être ton hypothèse qui est fausse.

Alors, change de question. Au lieu de « où est mon message ? », demande « que s'est-il passé juste avant ? ».

## Pour aller plus loin

Dans une autre log, tu trouves seulement ceci :

```text
CSV028I ABEND306-0C
        JOBNAME=PAIE01  STEPNAME=CALCUL
```

Quel message cherches-tu, et où ?

<details>
<summary>Réponse</summary>

Juste au-dessus : un message `CSV0…I` doit précéder `CSV028I`. Avec le code raison `0C`, on s'attend à `CSV019I`, qui signale un module situé dans une bibliothèque ou une concaténation non autorisée APF. Cette fois, la piste APF est la bonne.

Vérifie alors chaque bibliothèque du `STEPLIB` : une seule qui n'est pas autorisée suffit à faire perdre l'autorisation à toute la concaténation.

</details>

La suite, quand les messages ne suffisent plus, est dans [Un abend, et après ?](/comprendre/diagnostic/).

## Sources

- [z/OS MVS System Messages, volume 4, pour les messages CSV (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieam400_v3r1.pdf)
- [z/OS MVS System Codes, pour S306 et S806 (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieah700_v3r1.pdf)
- [Le message CSV025I, IBM](https://www.ibm.com/docs/en/zos/2.4.0?topic=messages-csv025i)
