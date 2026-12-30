---
title: 3 h du matin, tout continue
description: Du message de console au second site. Qui réagit quand un programme, un système ou un bâtiment tombe.
head:
  - tag: title
    content: "Haute disponibilité z/OS : sysplex, ARM, SFM et GDPS | Mainframe côté système"
---

À 3 h du matin, un sous-système s'arrête. À 3 h 01, il est reparti, et personne n'a été réveillé. À 8 h, les utilisateurs ne remarquent rien.

Ce n'est pas de la chance. À chaque niveau de panne, quelque chose a été prévu à l'avance.

## Une panne, quatre tailles

| Ce qui tombe | Ce qui prend le relais |
|---|---|
| un programme | l'automatisation, ou **ARM**, le relance |
| un système z/OS | les autres systèmes du **sysplex** continuent |
| une baie de disques | une copie, tenue à jour en permanence |
| un site entier | un second site |

Chaque ligne coûte plus cher que la précédente. Toutes les entreprises ne vont donc pas jusqu'en bas du tableau.

## Tout commence par un message

z/OS raconte ce qu'il fait sur la **console**, sous deux formes :

- un **WTO** (*Write To Operator*) informe ;
- un **WTOR** (*Write To Operator with Reply*) pose une question et attend la réponse.

Le second est le piège classique de la nuit. Voici un exemple fictif :

```text
*42 APP001A FICHIER DE REPRISE ABSENT. CONTINUER ? REPONDRE O OU N
```

Le programme qui a posé la question attend. Il ne consomme rien, il n'est pas en erreur, et la chaîne de nuit est arrêtée derrière lui. L'opérateur répond avec le numéro affiché :

```text
R 42,O
```

:::tip[Avant d'écrire un programme qui interroge l'opérateur]
Demande-toi qui répondra à 3 h du matin, et comment cette personne connaîtra la bonne réponse. Souvent, un paramètre ou un code retour vaut mieux qu'une question.
:::

## L'automatisation : réagir sans se réveiller

Une grande partie du travail d'un opérateur se résume à : « quand je vois ce message, je fais cela ». Une machine peut s'en charger.

```text
message  ──►  condition  ──►  action
« DB2P s'est      « arrêt non       « le relancer,
  arrêté »          demandé »         prévenir après 2 échecs »
```

Des produits comme **IBM Z System Automation** vont plus loin. On ne leur décrit pas seulement des réactions, mais un **état voulu** : « Db2 doit être disponible ». Ils comparent cet état à la réalité et agissent sur l'écart. C'est la même idée que [les objectifs de WLM](/comprendre/wlm/).

Ils connaissent aussi les **dépendances** : ils démarrent Db2 avant les applications qui l'utilisent, et arrêtent les applications avant Db2.

:::caution[Relancer n'est pas réparer]
Un programme qui tombe toutes les nuits et repart tout seul reste un problème. L'automatisation le rend même moins visible. Il faut donc compter les relances, et [chercher la cause](/comprendre/diagnostic/).
:::

### Et l'ordonnanceur ?

Ne confonds pas les deux. L'automatisation surveille **ce qui tourne**. L'ordonnanceur, comme Control-M, CA 7 ou IBM Z Workload Scheduler, décide **quand soumettre** les jobs et dans quel ordre. JES2 prend ensuite le relais, comme dans [La vie d'un job](/comprendre/vie-d-un-job/).

## Le sysplex : ne plus dépendre d'un seul système

Un **Parallel Sysplex** réunit plusieurs systèmes z/OS qui travaillent sur les mêmes données. Si l'un s'arrête, les autres continuent.

La difficulté est de partager sans se marcher dessus. Deux systèmes ne doivent pas modifier la même ligne au même moment. Une partition spécialisée, la **coupling facility**, garde donc en commun les verrous, des données en cache et des listes. Pour qu'elle ne devienne pas à son tour le point faible, on en prévoit en général deux.

### Quand un programme tombe : ARM

**ARM** (*Automatic Restart Manager*) fait partie de z/OS. Il relance un job ou une tâche démarrée :

- sur le **même système**, si seul le programme est tombé ;
- sur un **autre système** du sysplex, si c'est le système qui est tombé.

Ce n'est pas magique : le programme doit s'être enregistré auprès d'ARM, et une politique ARM doit être active.

### Quand un système ne répond plus : SFM

Un système silencieux est plus gênant qu'un système arrêté. Est-il mort, ou seulement figé ? S'il se réveille et recommence à écrire, alors que les autres ont repris son travail, les données sont en danger.

**SFM** (*Sysplex Failure Management*) applique la règle fixée à l'avance. Il peut **isoler** le système : ses entrées-sorties sont stoppées et il ne peut plus toucher aux données partagées. On l'exclut d'abord, on reprend son travail ensuite.

### L'autre avantage : arrêter sans arrêter

Le sysplex sert aussi les jours sans panne. Pour installer une maintenance, on redémarre les systèmes **un par un**, pendant que les autres portent la charge. C'est le *rolling IPL*.

Une condition s'impose : que ton application puisse tourner sur plusieurs systèmes. Certains choix de développement l'en empêchent :

- garder des données en mémoire dans une seule région CICS ;
- écrire en dur le nom d'un système ;
- utiliser un fichier qui n'est accessible que d'un seul côté.

La haute disponibilité se perd donc parfois dans le code, et non dans l'infrastructure.

## Perdre un site : deux questions à poser au métier

| Sigle | Question |
|---|---|
| **RTO** (*Recovery Time Objective*) | combien de temps peut-on rester arrêté ? |
| **RPO** (*Recovery Point Objective*) | combien de données peut-on perdre ? |

```text
dernière
copie       sinistre     reprise
  │            │            │
──●────────────✕────────────●──►
  └─── RPO ────┘└─── RTO ───┘
```

Avec une sauvegarde par jour envoyée sur un autre site, on peut perdre une journée de travail ou plus. Pour faire mieux, il faut copier les disques en continu.

### Copie synchrone ou asynchrone ?

| | Synchrone | Asynchrone |
|---|---|---|
| L'écriture est terminée quand… | les **deux** sites l'ont reçue | le **premier** site l'a reçue |
| Perte possible | aucune, si la copie est à jour | souvent quelques secondes, sans garantie |
| Distance | limitée | très grande |
| Chez IBM | Metro Mirror | Global Mirror |

La limite de distance ne vient pas d'un mauvais produit, mais de la vitesse de la lumière. Dans une fibre, un signal met environ 1 milliseconde pour faire l'aller-retour sur 100 km. En synchrone, **chaque écriture** paie ce délai au minimum.

En asynchrone, le retard dépend de la charge et du réseau. Si les écritures arrivent plus vite que la liaison ne peut les transmettre, il augmente. Le RPO est donc un objectif à surveiller, pas une promesse.

**GDPS** est la solution d'IBM qui surveille ces copies et orchestre la bascule. Sa fonction **HyperSwap** permet de passer d'une baie de disques à l'autre sans arrêter les applications.

:::caution[Une copie n'est pas une sauvegarde]
Si un programme efface la mauvaise table, la réplication recopie fidèlement l'erreur sur le second site. Elle protège d'une panne, pas d'une bêtise. Il faut donc aussi des sauvegardes, qui gardent un état plus ancien.
:::

## À observer toi-même

Ces commandes affichent sans rien modifier. Tape-les dans SDSF, si tes droits le permettent :

Les questions en attente de réponse :

```text
/D R,L
```

Les systèmes du sysplex :

```text
/D XCF
```

Si `D R,L` est refusée, le panneau `SR` de SDSF montre les mêmes questions, là encore selon tes droits. Ne réponds jamais à un message que tu ne connais pas.

Pose ensuite cette question à ton équipe : « si ce système s'arrête maintenant, mon application continue-t-elle ailleurs ? »

## À retenir

1. Un WTOR sans réponse bloque sans provoquer d'erreur.
2. ARM relance un programme, SFM écarte un système qui ne répond plus.
3. Le RTO mesure un arrêt, le RPO une perte. Et une copie ne remplace pas une sauvegarde.

## Sources

- [z/OS MVS Setting Up a Sysplex (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieaf100_v3r1.pdf)
- [z/OS MVS System Commands (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieag100_v3r1.pdf)
- [System z Parallel Sysplex Best Practices, Redbook (PDF)](https://www.redbooks.ibm.com/redbooks/pdfs/sg247817.pdf)
- [IBM GDPS: An Introduction to Concepts and Capabilities, Redbook (PDF)](https://www.redbooks.ibm.com/redbooks/pdfs/sg246374.pdf)
- [IBM Z System Automation, Getting Started Guide (PDF)](https://www.ibm.com/docs/en/SSWRCJ_4.4.0/pdf/Get_Started_Guide.pdf)
