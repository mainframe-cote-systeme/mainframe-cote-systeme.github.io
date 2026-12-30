---
title: L'IPL, un jeu de piste
description: Comment z/OS démarre, du LOADPARM aux sous-systèmes, en suivant la chaîne des fichiers de paramètres.
head:
  - tag: title
    content: "IPL z/OS : comprendre le démarrage du mainframe | Mainframe côté système"
---

Quand ton job tourne, tout est déjà en place : le catalogue, JES2, les bibliothèques, Db2. L'**IPL** (*Initial Program Load*) est l'opération qui construit tout cela. C'est le démarrage de z/OS.

## Le problème : démarrer sans rien connaître

Dans ton JCL, tu écris `DSN=PROD.CLIENTS` et z/OS trouve le fichier grâce au catalogue. Au début de l'IPL, **le catalogue n'est pas encore ouvert**. Le système ne peut donc chercher aucun fichier par son nom.

La solution tient en une règle : **chaque étape indique où trouver la suivante.** Il suffit de fournir le premier indice à la main.

```text
LOADPARM  →  LOADxx  →  IEASYSxx  →  PROGxx, IEFSSNxx, SMFPRMxx…
(saisi)      (où ?)     (quoi ?)      (comment ?)
```

## 1. Le premier indice : le LOADPARM

L'opérateur lance l'IPL depuis la **HMC** (*Hardware Management Console*), la console de la machine physique. Il donne deux informations :

- l'**adresse de chargement** : le disque qui contient le système, appelé *sysres* ;
- le **LOADPARM**, une chaîne de 8 caractères.

| Position | Contenu |
|---|---|
| 1 à 4 | adresse du disque qui contient l'IODF, où commence la recherche de `LOADxx` |
| 5 et 6 | suffixe du membre `LOADxx` (`00` par défaut) |
| 7 | affichage des messages et questions à l'opérateur pendant l'IPL |
| 8 | suffixe du noyau (`IEANUC01` par défaut) |

Avec le LOADPARM `0A80P1`, z/OS cherche donc le membre `LOADP1` sur le disque `0A80`. Sur un PC, ce serait l'entrée choisie dans le menu de démarrage.

## 2. `LOADxx` : où se trouve tout le reste

z/OS cherche ce membre dans cet ordre, en lisant directement les disques, sans catalogue :

1. `SYS0.IPLPARM` à `SYS9.IPLPARM`, sur le disque de l'IODF ;
2. `SYS1.PARMLIB`, sur le disque de l'IODF ;
3. `SYS1.PARMLIB`, sur la sysres.

:::caution[Il cherche une bibliothèque, pas un membre]
La recherche s'arrête à la **première bibliothèque trouvée**. Si `LOADxx` n'y est pas, z/OS ne regarde pas dans la suivante : il s'arrête dans un état d'attente (*wait state*). Un `SYS0.IPLPARM` créé sans y placer le bon membre peut donc empêcher le démarrage.
:::

Voici un exemple simplifié, avec des noms fictifs. Dans un vrai membre, les colonnes sont fixes.

```text
IODF     00 SYS1            ← la configuration matérielle
SYSCAT   …MASTER.CATALOG    ← le catalogue maître
SYSPARM  (00,P1)            ← lire IEASYS00, puis IEASYSP1
IEASYM   (00,P1)            ← les symboles système
PARMLIB  SITE.PARMLIB       ← la liste des PARMLIB
PARMLIB  SYS1.PARMLIB
```

À partir de là, le catalogue maître est connu et les noms de fichiers deviennent utilisables.

:::note[Une règle qui en découle]
Une bibliothèque de la liste PARMLIB doit être cataloguée, sauf si elle est sur la sysres ou si son volume est indiqué dans `LOADxx`. À ce stade, seul le catalogue maître est disponible : c'est donc là qu'elle doit figurer.
:::

## 3. `IEASYSxx` : l'aiguillage

`IEASYSxx` contient peu de réglages directs. La plupart de ses lignes désignent d'autres membres par leur suffixe :

| Dans `IEASYSxx` | Membre lu | Ce qu'il règle |
|---|---|---|
| `PROG=P1` | `PROGP1` | bibliothèques autorisées (APF) et LNKLST |
| `SSN=P1` | `IEFSSNP1` | sous-systèmes |
| `SMF=P1` | `SMFPRMP1` | enregistrements d'activité SMF |
| `OMVS=P1` | `BPXPRMP1` | z/OS UNIX |

## Premier trouvé ou dernier lu ?

Deux règles de priorité se croisent, et elles vont en sens inverse.

| | Liste des `PARMLIB` | Liste `SYSPARM` |
|---|---|---|
| On cherche | un **membre** | la valeur d'un **paramètre** |
| Qui gagne | la **première** bibliothèque qui le contient | le **dernier** `IEASYSxx` lu |
| Équivalent connu | un `STEPLIB` concaténé | une affectation qui écrase la précédente |

Si `IEASYS00` contient `MAXUSER=250` et `IEASYSP1` contient `MAXUSER=500`, `SYSPARM (00,P1)` donne 500.

La première règle permet de **surcharger sans toucher à l'original**. On place le membre modifié dans `SITE.PARMLIB`, devant `SYS1.PARMLIB`. Les membres ne sont pas fusionnés : la version trouvée en premier est prise en entier.

## 4. Le système prend vie

Une fois les paramètres lus, z/OS prépare la mémoire commune, démarre ses propres *address spaces*, puis JES2. Viennent ensuite le réseau, TSO, Db2 et CICS, souvent lancés dans le bon ordre par un outil d'automatisation.

C'est seulement là qu'un `SUBMIT` peut fonctionner.

## Ce que cela change pour toi

`EXEC PGM=MONPROG` fonctionne sans que tu indiques où est le runtime COBOL. Ce n'est pas magique : un `PROGxx`, désigné par un `IEASYSxx`, lui-même désigné par un `LOADxx`, a placé la bibliothèque `CEE.SCEERUN` dans le LNKLST.

## À observer toi-même

Ces deux commandes affichent le résultat de la chaîne. Elles se lancent depuis SDSF, si tu as le droit d'émettre des commandes système :

Le `LOADxx` utilisé, les suffixes `IEASYS` et la date de l'IPL :

```text
/D IPLINFO
```

La liste des PARMLIB, dans l'ordre :

```text
/D PARMLIB
```

## À retenir

1. Chaque fichier de l'IPL indique où trouver le suivant.
2. `LOADxx` dit **où** chercher, `IEASYSxx` dit **quoi** charger.
3. Pour un membre, la première bibliothèque gagne. Pour un paramètre, le dernier `IEASYSxx` gagne.

## Sources

- [LOADxx, documentation z/OS 3.1](https://www.ibm.com/docs/en/zos/3.1.0?topic=sys1parmlib-loadxx-system-configuration-data-sets)
- [z/OS MVS Initialization and Tuning Reference (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieae200_v3r1.pdf)
- [IPL Logic Flow, IBM (PDF)](https://www.ibm.com/support/pages/system/files/inline-files/PRS3699_IPL_Logic_Flow_V2.pdf)
