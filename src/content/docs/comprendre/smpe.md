---
title: SMP/E expliqué avec Windows Update
description: RECEIVE, APPLY, RESTORE et ACCEPT, l'outil qui installe et corrige les logiciels z/OS, à partir d'une comparaison familière.
head:
  - tag: title
    content: "SMP/E : RECEIVE, APPLY, ACCEPT expliqués simplement | Mainframe côté système"
---

Tu as déjà subi Windows Update. Tu connais donc la moitié de **SMP/E** (*System Modification Program/Extended*), l'outil qui installe et corrige z/OS, CICS, Db2 ou le compilateur COBOL.

## Le problème : savoir ce qui est installé

Un système z/OS réunit des dizaines de produits et des milliers de modules. Un correctif peut en remplacer plusieurs et dépendre d'autres correctifs. Il faut donc répondre à tout moment à trois questions :

- Quel correctif a fourni la version actuelle de ce module ?
- Que faut-il installer avant celui-ci ?
- Comment revenir en arrière s'il pose problème ?

Copier des modules à la main ne permet pas d'y répondre. SMP/E tient un **inventaire** et fait toutes les copies lui-même.

## Le dictionnaire

| z/OS | Équivalent Windows |
|---|---|
| **PTF** | une mise à jour KB |
| **APAR** | le problème que la KB corrige |
| **FMID** | l'identifiant d'une fonctionnalité installable, comme WSL ou Hyper-V |
| **SYSMOD** | le terme général : tout paquet que SMP/E sait installer |
| **CSI** | l'inventaire de ce qui est installé |

## Le cycle de vie d'un correctif

```text
            RECEIVE              APPLY               ACCEPT
Livraison ─────────► GLOBAL ─────────► TARGET ─────────► DLIB
                     reçu              actif             référence
                                         ▲                 │
                                         └──── RESTORE ────┘
                                          (avant ACCEPT)
```

### RECEIVE : télécharger

Le correctif est enregistré, mais pas installé. Aucun programme ne change.

### APPLY : installer

SMP/E copie les nouveaux modules dans les **bibliothèques cibles** (*target libraries*), celles que le système utilise. `SYS1.LINKLIB` en est une.

`APPLY CHECK` fait d'abord une simulation. SMP/E signale les prérequis manquants et liste les bibliothèques qui seraient modifiées, sans les toucher.

:::tip[Installé ne veut pas dire actif]
Un module déjà chargé en mémoire n'est pas remplacé par la copie sur disque. Selon le cas, il faut rafraîchir une liste, redémarrer un sous-système ou faire un IPL.
:::

### RESTORE : désinstaller

SMP/E reprend l'ancienne version dans les **bibliothèques de distribution** (*DLIB*), la copie de référence, et la remet dans les bibliothèques cibles.

### ACCEPT : le point de non-retour

`ACCEPT` met le correctif dans la copie de référence. L'ancienne version n'y est plus : **`RESTORE` devient impossible pour ce correctif.**

Windows a un équivalent. Son dossier `WinSxS` conserve les versions précédentes des composants. Après la commande `DISM /Online /Cleanup-Image /StartComponentCleanup /ResetBase`, les mises à jour déjà installées ne peuvent plus être désinstallées.

C'est pourquoi on laisse en général passer du temps entre `APPLY` et `ACCEPT`.

## L'inventaire et le contenu

C'est la distinction qui rend SMP/E lisible :

- la **CSI** contient des **fiches**. C'est un KSDS VSAM, sans aucun code exécutable ;
- les **bibliothèques** contiennent le **code**. Ce sont des PDS ou des PDSE.

La CSI est organisée en trois types de zones, une par étape du cycle :

| Zone | Ce qu'elle décrit | Où est le contenu |
|---|---|---|
| **GLOBAL** | ce qui a été reçu | `SMPPTS` |
| **TARGET** | ce qui est installé | bibliothèques cibles |
| **DLIB** | la référence | bibliothèques de distribution |

Si tu connais Db2, la CSI joue le rôle du catalogue et les bibliothèques celui des tablespaces.

Chaque commande fait donc deux choses : elle copie du contenu et met à jour une fiche.

## Suivre un module

Pour chaque module, la zone TARGET garde trois sortes d'identifiants :

- le **FMID** : le produit auquel il appartient ;
- le **RMID** : le dernier SYSMOD qui l'a **remplacé** en entier ;
- les **UMID** : les SYSMOD qui l'ont seulement **modifié** depuis ce remplacement. Il n'y en a pas toujours.

Si le FMID et le RMID sont identiques, aucun correctif n'a remplacé le module depuis l'installation du produit. Sinon, le RMID désigne le SYSMOD en cause : souvent une PTF, mais aussi parfois un correctif provisoire ou une modification du site, un *USERMOD*. C'est souvent la première information demandée par le support IBM.

## Là où la comparaison s'arrête

- **Windows Update décide souvent pour toi.** Avec SMP/E, chaque étape est choisie et lancée par le sysprog.
- **SMP/E travaille en général sur une copie du système.** On corrige un jeu de disques inactif, puis on démarre dessus. Revenir en arrière peut alors consister à redémarrer sur l'ancien jeu.
- **SMP/E ne gère pas le paramétrage du site.** Il installe le code. Les réglages sont dans la PARMLIB, lue pendant [l'IPL](/comprendre/ipl/).

## À observer toi-même

Si ton site te donne accès au dialogue ISPF de SMP/E, l'option **Query** permet de lire la CSI sans rien modifier. Dans une zone TARGET, cherche une entrée de type `MOD` et compare son FMID et son RMID.

## À retenir

1. `RECEIVE` stocke, `APPLY` installe, `ACCEPT` fige la référence.
2. `RESTORE` n'est possible qu'avant `ACCEPT`.
3. La CSI contient des fiches, les bibliothèques contiennent le code.

## Sources

- [z/OS SMP/E User's Guide (PDF)](https://www.ibm.com/docs/en/SSLTBW_2.5.0/pdf/gim3000_v2r5.pdf)
- [z/OS SMP/E Commands (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/gim1000_v3r2.pdf)
- [Nettoyer le dossier WinSxS, Microsoft](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/clean-up-the-winsxs-folder?view=windows-11)
