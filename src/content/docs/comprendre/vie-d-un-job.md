---
title: La vie d'un job, de SUBMIT à la purge
description: Les phases d'un job sous JES2, et comment savoir pourquoi il attend ou à quel moment il a échoué.
head:
  - tag: title
    content: "JES2 : la vie d'un job z/OS, de SUBMIT à la purge | Mainframe côté système"
---

Tu tapes `SUBMIT`, puis tu regardes le résultat dans SDSF. Entre les deux, **JES2** (*Job Entry Subsystem 2*) a reçu ton job, l'a mis en file, l'a confié à z/OS et a rangé ses sorties.

## Le problème : plus de jobs que de places

Des centaines de jobs peuvent arriver en même temps. Les lancer tous à la fois saturerait la machine. Il faut donc les **stocker**, les **trier** et les **lancer au bon rythme**.

JES2 s'appuie pour cela sur deux éléments : un espace disque, le **spool**, et des emplacements d'exécution, les **initiators**.

## Les phases

```text
Entrée → Conversion → Attente → Exécution → Sortie → Purge
                      (file)    (initiator)  (spool)
```

| Phase | Ce qui se passe |
|---|---|
| **Entrée** | JES2 lit le JCL, attribue un numéro au job et le range sur le spool |
| **Conversion** | le JCL est fusionné avec les procédures cataloguées et sa syntaxe est contrôlée |
| **Exécution** | un initiator prend le job, puis z/OS alloue les fichiers et lance chaque étape |
| **Sortie** | les `SYSOUT` sont sur le spool, prêts à être consultés ou imprimés |
| **Purge** | l'espace du spool est libéré et le job disparaît |

JES2 pilote toutes ces phases sauf l'exécution, qui revient à z/OS lui-même.

## L'initiator, une place de parking

Un **initiator** est un address space qui exécute un job à la fois. Chacun accepte une liste de **classes**, celles du paramètre `CLASS=` de ta carte `JOB`.

Si un seul initiator accepte la classe `G` et qu'il est occupé, ton job attend. Le processeur peut être presque inactif, cela n'y change rien : il manque une place, pas de la puissance.

:::note[Avec WLM]
Pour certaines classes, c'est WLM, le gestionnaire de charge de z/OS, qui démarre et arrête les initiators selon les besoins. Le principe reste le même : pas d'initiator, pas d'exécution.
:::

## « Mon job ne démarre pas »

Commence par vérifier s'il a démarré. Dans SDSF, sur le panneau `ST`, un job en file `EXECUTION` avec une position mais sans système actif **attend encore**.

**S'il n'a pas démarré :**

- il est retenu (`TYPRUN=HOLD`), ou sa classe est gelée ;
- tous les initiators de sa classe sont occupés ;
- aucun initiator n'accepte sa classe, et il peut attendre indéfiniment ;
- un job du même nom s'exécute déjà, et le site interdit les doublons.

**S'il a démarré mais n'avance pas,** il attend peut-être un fichier que quelqu'un d'autre utilise, par exemple avec `DISP=OLD`. Un message `waiting for data sets` le signale alors dans la log.

## « JCL ERROR » : à quel moment ?

Deux erreurs très différentes portent ce nom.

| | Erreur de conversion | Erreur d'allocation |
|---|---|---|
| Exemple | mot-clé mal écrit, procédure absente | fichier inexistant |
| Le job a-t-il eu un initiator ? | non | oui |
| Des étapes ont-elles pu s'exécuter ? | **aucune** | **oui**, celles qui précèdent |
| `TYPRUN=SCAN` la détecte-t-il ? | oui | non |

La différence compte au moment de relancer. Après une erreur d'allocation à l'étape 5, les étapes 1 à 4 ont déjà modifié des fichiers.

## Le spool, une ressource partagée

Le JCL et les sorties de **tous** les jobs sont sur le spool. S'il se remplit, tout le système est touché. Un programme qui boucle sur un `DISPLAY` peut suffire.

Le sysprog surveille donc son taux d'occupation, fixe un seuil d'alerte et organise la purge des anciennes sorties.

## À observer toi-même

Dans SDSF, ouvre un de tes anciens jobs avec `?` :

| Fichier | Ce qu'il raconte |
|---|---|
| `JESMSGLG` | le déroulement : `$HASP373` au démarrage, `$HASP395` à la fin |
| `JESJCL` | le JCL après conversion, procédures comprises |
| `JESYSMSG` | l'allocation des fichiers et la fin de chaque étape |

Le préfixe d'un message indique qui parle : `$HASP` pour JES2, `IEF` pour la gestion des jobs de z/OS, `ICH` ou `IRR` pour RACF.

## À retenir

1. Un job attend un **initiator de sa classe**, pas seulement du processeur.
2. Une `JCL ERROR` peut arriver **avant** ou **pendant** l'exécution.
3. Le spool est commun à tous : une sortie excessive est un problème collectif.

## Sources

- [z/OS JES2 Introduction (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/hasa800_v3r2.pdf)
- [z/OS JES2 Initialization and Tuning Guide (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/hasa300_v3r1.pdf)
