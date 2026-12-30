---
title: Ta session TSO est un job comme un autre
description: Une manipulation de dix minutes pour voir sa propre session TSO du côté du système.
head:
  - tag: title
    content: "Session TSO : l'observer avec SDSF et ISPF | Mainframe côté système"
---

**Durée :** 10 minutes. **Accès requis :** ISPF et SDSF. Tout est en lecture seule, et aucun job n'est soumis.

## L'idée

Tu vois ta session TSO comme un écran et ton batch comme un job. Pour z/OS, les deux sont du travail qui s'exécute dans un **address space**, un espace de mémoire virtuelle isolé des autres.

| Type | Ce que c'est | Ce qui le déclenche | Numéro JES2 |
|---|---|---|---|
| **JOB** | un batch | `SUBMIT` | `JOBnnnnn` ou `Jnnnnnnn` |
| **STC** | une tâche démarrée : CICS, Db2, TCP/IP… | la commande `START` | `STCnnnnn` ou `Snnnnnnn` |
| **TSU** | une session TSO | ton `LOGON` | `TSUnnnnn` ou `Tnnnnnnn` |

Une différence compte : un batch s'exécute dans l'address space d'un **initiator**, qui enchaîne les jobs. Ta session, elle, reçoit le sien au `LOGON` et le garde jusqu'au `LOGOFF`.

## Manip 1 : trouve-toi dans SDSF

1. Ouvre SDSF, puis tape ces commandes en remplaçant `MONUSER` par ton user ID :

   ```text
   PREFIX MONUSER*
   OWNER MONUSER
   ST
   ```

2. Cherche la ligne qui porte ton user ID et un numéro en `TSU` ou en `T`. **C'est toi, en ce moment.**
3. Tape `?` devant cette ligne pour voir ses fichiers. Si `JESJCL` est présent, ouvre-le avec `S`.

Tu y trouveras le JCL de ta session. Il exécute une procédure cataloguée, la **logon proc**, dont le nom figure aussi sur ton écran de connexion.

## Manip 2 : regarde tes propres DD

Sur la ligne de commande ISPF :

```text
TSO ISRDDN
```

La liste affiche toutes les allocations de ta session : `ISPPLIB` pour les panels, `SYSPROC` et `SYSEXEC` pour tes CLIST et REXX. Ce sont des DD, comme dans un batch, avec les mêmes concaténations.

Quitte avec `F3`.

## Manip 3 : lis ton numéro d'address space

Chaque address space porte un numéro, l'**ASID**. Ce REXX le lit directement en mémoire. Copie-le dans un membre `QUISUISJE` d'une bibliothèque à toi :

```text title="QUISUISJE (REXX)"
/* REXX - lecture seule */
numeric digits 20
ascb = c2d(storage('224',4))           /* PSAAOLD  : mon ASCB  */
asid = c2d(storage(d2x(ascb+36),2))    /* ASCBASID : mon ASID  */
say 'Systeme    :' mvsvar('SYSNAME')
say 'Utilisateur:' sysvar('SYSUID')
say 'ASID       :' asid '(hexa' d2x(asid)')'
```

Puis lance-le, en adaptant le nom de la bibliothèque :

```text
TSO EX 'MONUSER.EXEC(QUISUISJE)' EXEC
```

L'adresse `224` se trouve dans la **PSA**, une zone située au tout début de la mémoire. Elle contient un pointeur vers l'**ASCB**, la fiche que z/OS tient sur ton address space. En COBOL, ce serait un `SET ADDRESS OF … TO` suivi d'une lecture en `LINKAGE SECTION`.

## Le déclic

Ta session a un JCL, des DD, un numéro JES et un address space. Ce que tu sais du batch s'applique donc à elle :

- un DD manquant dans la logon proc, et un outil ISPF ne démarre plus ;
- une région trop petite, et un gros traitement interactif échoue faute de mémoire ;
- un opérateur peut l'annuler, comme un job.

C'est aussi pourquoi le sysprog a si peu de mécanismes différents à surveiller.

## Pour aller plus loin

Relance le REXX, puis déconnecte-toi, reconnecte-toi et relance-le encore. À quel moment l'ASID peut-il changer, et pourquoi ?

<details>
<summary>Réponse</summary>

Dans une même session, l'ASID reste identique, car l'address space est le même. Après une reconnexion, z/OS en crée un nouveau, avec un numéro libre à ce moment-là. Il peut être différent, ou identique par hasard.

</details>

## Sources

- [z/OS JES2 Commands (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/hasa200_v3r1.pdf)
- [Afficher la sortie d'un job avec SDSF](https://www.ibm.com/docs/en/zos/3.1.0?topic=information-using-sdsf-view-output-from-job)
