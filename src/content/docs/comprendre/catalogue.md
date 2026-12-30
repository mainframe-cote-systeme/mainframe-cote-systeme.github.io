---
title: Un nom de fichier n'est pas une adresse
description: Catalogue maître, alias, catalogue utilisateur et VTOC, ou comment z/OS retrouve un fichier à partir de son nom.
head:
  - tag: title
    content: "Catalogue z/OS et VTOC : comment un fichier est retrouvé | Mainframe côté système"
---

Tu écris `DSN=PROD.CLIENTS.FICHIER,DISP=SHR` et z/OS ouvre le bon fichier parmi des milliers de volumes. Ton JCL ne dit pourtant pas où il se trouve.

## Le problème : les données déménagent

Un fichier peut changer de disque : migration, restauration, nouveau matériel. Si chaque JCL contenait le nom du volume, il faudrait tous les corriger. z/OS sépare donc le **nom** de l'**emplacement**, comme un annuaire sépare un nom d'un numéro.

## Deux annuaires, deux questions

| | Catalogue | VTOC |
|---|---|---|
| Question | **sur quel volume** est ce fichier ? | **à quel endroit** du volume ? |
| Portée | de nombreux volumes | un seul volume |
| Équivalent | l'annuaire de la ville | le plan de l'immeuble |

La **VTOC** (*Volume Table Of Contents*) est présente sur chaque disque. Elle décrit ses fichiers et leurs **extents**, c'est-à-dire leurs zones de pistes contiguës.

## Le chemin complet

```text
PROD.CLIENTS.FICHIER
  │
  ▼
Catalogue maître         « PROD » est un alias de CATALOG.PROD
  │
  ▼
Catalogue utilisateur    le fichier est sur le volume PRD042
  │
  ▼
VTOC de PRD042           il occupe telles pistes
```

Le **catalogue maître** est le point d'entrée du système. Il contient surtout les fichiers de z/OS et des **alias**. Un alias associe le premier qualifiant d'un nom, le *HLQ*, à un **catalogue utilisateur**.

Ce découpage garde le catalogue maître petit et stable. Il limite aussi les dégâts : si le catalogue d'une application est endommagé, les autres continuent de fonctionner.

:::note[Le troisième larron : le VVDS]
Le schéma est simplifié. Un volume qui contient des fichiers VSAM ou gérés par SMS possède aussi un **VVDS** (*VSAM Volume Data Set*). Il garde les caractéristiques de ces fichiers, comme leurs classes SMS. Le catalogue utilisateur, appelé **BCS** dans la documentation, et le VVDS forment ensemble le catalogue au sens d'IBM. Pour ces fichiers, les trois structures doivent donc rester d'accord : BCS, VVDS et VTOC.
:::

## Quand les deux annuaires se contredisent

Le catalogue et la VTOC sont mis à jour séparément. Ils peuvent donc diverger.

| Catalogue | VTOC | Ce que tu constates |
|---|---|---|
| présent | présent | tout va bien |
| **absent** | présent | « data set not found », alors que le fichier existe |
| présent | **absent** | z/OS cherche sur le volume indiqué et ne trouve rien |

Dans le deuxième cas, le fichier n'est pas perdu. Il faut le cataloguer de nouveau.

### Le piège de `NOT CATLGD 2`

Ce message apparaît en fin d'étape, quand un job crée un fichier avec `DISP=(NEW,CATLG)`. Contrairement à ce qu'on croit souvent, le code 2 ne signale pas un fichier introuvable : il indique que **ce nom est déjà dans le catalogue**.

Le nouveau fichier a été créé, mais il n'est pas catalogué. Le nom continue de désigner **l'ancien**. L'étape suivante peut donc relire d'anciennes données sans aucune erreur.

Pour un fichier géré par SMS, z/OS refuse en général la création dès l'allocation, ce qui évite ce piège.

## Qui choisit le volume ?

Aujourd'hui, c'est rarement toi. **SMS** (*Storage Management Subsystem*) applique des règles écrites par le sysprog stockage, les **routines ACS**. D'après le nom du fichier, sa taille ou l'utilisateur, elles attribuent des classes et un groupe de volumes. SMS choisit ensuite le disque dans ce groupe.

C'est aussi pourquoi un `VOL=SER=` codé dans un JCL est souvent ignoré.

## À observer toi-même

Remplace `MONUSER` par ton user ID et `MONUSER.JCL` par un de tes fichiers :

Ton alias et ton catalogue utilisateur :

```text
TSO LISTCAT ENT('MONUSER') ALL
```

Le volume et les classes SMS d'un fichier :

```text
TSO LISTCAT ENT('MONUSER.JCL') ALL
```

Dans ISPF 3.4, indique ensuite ton HLQ **et** ce volume. Sans volume, ISPF interroge le catalogue. Avec un volume, il lit la VTOC. C'est la façon la plus simple de comparer les deux annuaires.

:::caution[Reste précis]
Donne toujours un nom ou un HLQ exact. Un joker en première position oblige à parcourir tous les catalogues du système.
:::

## À retenir

1. Le catalogue donne le volume, la VTOC donne les pistes.
2. Le catalogue maître renvoie vers les catalogues utilisateurs grâce aux alias.
3. `NOT CATLGD 2` signifie « nom déjà catalogué », pas « fichier introuvable ».

## Sources

- [z/OS DFSMS Managing Catalogs (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/idac100_v3r1.pdf)
- [ABCs of z/OS System Programming, volume 3 (PDF)](https://www.redbooks.ibm.com/redbooks/pdfs/sg246983.pdf)
