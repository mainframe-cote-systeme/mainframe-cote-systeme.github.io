---
title: CICS et Db2, vus de l'autre côté
description: Address spaces, paramètres, définitions, journal. Ce qui existe avant ton premier EXEC CICS, et ce qui se passe après une panne.
head:
  - tag: title
    content: "CICS et Db2 côté système : SIT, CSD, DSNZPARM, logs | Mainframe côté système"
---

Tu écris `EXEC CICS READ` ou `EXEC SQL SELECT` depuis des années. Côté développeur, CICS et Db2 sont des services qui répondent. Côté système, ce sont des programmes qu'il faut démarrer, paramétrer et savoir relever après une chute.

Bonne nouvelle : les deux posent les mêmes quatre questions.

| Question | CICS | Db2 |
|---|---|---|
| Où tourne-t-il ? | une **région** : un address space | un **sous-système** : plusieurs address spaces |
| Où sont ses paramètres ? | la **SIT** | le module **DSNZPARM** |
| Où sont décrits les objets ? | le **CSD** | le **catalogue Db2** |
| Comment se relève-t-il ? | son **journal système** | ses **logs** et le **BSDS** |

## Où ça tourne

### Une région CICS

Une région est un seul address space, dans lequel s'exécutent de nombreuses transactions. Un programme qui boucle ou qui déborde peut donc gêner ses voisins.

Les grands sites répartissent les rôles entre plusieurs régions :

- **TOR** : elle reçoit les terminaux ;
- **AOR** : elle exécute les programmes ;
- **FOR** : elle détient les fichiers.

Ta transaction peut passer par les trois sans que ton code le sache.

### Un sous-système Db2

Pour un Db2 nommé `DB2P`, tu verras dans SDSF :

| Address space | Rôle | Ce que tu en connais |
|---|---|---|
| `DB2PMSTR` | démarrage, arrêt, connexions, logs | `COMMIT` et `ROLLBACK` |
| `DB2PDBM1` | accès aux données | tes requêtes |
| `DB2PDIST` | connexions distantes | JDBC, ODBC |
| IRLM (nom choisi par le site) | verrous | tes `SQLCODE -911` et `-913` |

## Les paramètres

La **SIT** (*System Initialization Table*) contient les réglages de la région. On la complète au démarrage par le `PARM` de la carte `EXEC` et par le fichier `SYSIN`. Une même table peut ainsi servir de base à plusieurs régions.

**DSNZPARM** joue ce rôle pour Db2. Ce n'est pas un membre de texte, mais un module compilé. La commande `-SET SYSPARM` en charge une nouvelle version sans arrêter Db2, mais certains paramètres ne peuvent pas être modifiés de cette façon.

## Les définitions

Tu livres un programme `CLIPGM` et une transaction `CLI1`. Pour CICS, ils n'existent pas tant qu'ils n'ont pas de définition. Le plus souvent, elle se trouve dans le **CSD** (*CICS System Definition*), un fichier VSAM.

L'opération se fait en deux temps :

```text
CEDA DEFINE  ...    écrit la définition dans le CSD
CEDA INSTALL ...    la charge dans la région qui tourne
```

Une définition présente dans le CSD, mais pas installée, reste sans effet. C'est une cause classique de « pourtant, je l'ai définie ».

:::note[Et si un programme marche sans définition ?]
Le site a peut-être activé l'**autoinstall** : au premier appel, CICS crée lui-même la définition du programme. Pour les programmes, cette fonction est désactivée par défaut (`PGAIPGM=INACTIVE`). Des définitions peuvent aussi être livrées avec l'application, dans un *bundle*. Demande quelle méthode ton site utilise.
:::

Côté Db2, `CREATE TABLE` fait les deux à la fois : l'objet est créé et décrit dans le catalogue, les tables `SYSIBM`. Ce catalogue n'a rien à voir avec [celui des fichiers](/comprendre/catalogue/). Les deux se rejoignent pourtant : les données de Db2 sont rangées dans des fichiers VSAM, eux-mêmes catalogués.

## Le journal : pourquoi `COMMIT` tient sa promesse

Quand Db2 modifie une ligne, il la modifie en mémoire. Récrire aussitôt la page sur disque serait trop lent. Que se passe-t-il si la machine s'arrête à cet instant ?

La réponse tient en une règle : **le journal est écrit sur disque avant que `COMMIT` rende la main**. La page de données peut attendre, car le journal suffit à refaire la modification.

```text
UPDATE  ──► page modifiée en mémoire
        ──► modification notée dans le log
COMMIT  ──► log écrit sur disque ──► « c'est validé »
   ...
plus tard ──► page écrite sur disque
```

Le log actif a une taille limitée. Quand un fichier est plein, Db2 passe au suivant et copie le premier dans un **log d'archive**. Le **BSDS** (*Bootstrap Data Set*) tient l'inventaire : quel fichier contient quelle portion du journal.

## Après une panne

### Db2 : avancer, puis reculer

Au redémarrage, Db2 suit quatre phases :

1. il retrouve la **fin du journal** ;
2. il fait la liste des **travaux en cours** au moment de la panne ;
3. il relit le journal **vers l'avant** et refait les modifications qui n'avaient pas atteint le disque ;
4. il relit le journal **vers l'arrière** et annule ce qui n'était pas validé.

Voilà pourquoi un batch qui met à jour des millions de lignes sans `COMMIT` inquiète l'équipe système. Si Db2 s'arrête en plein milieu, tout ce travail est à annuler.

### CICS : quatre façons de démarrer

| Démarrage | Quand | Effet |
|---|---|---|
| *Warm* | après un arrêt normal | la région retrouve son état précédent |
| *Emergency* | après une panne | pareil, puis annulation des transactions en cours |
| *Cold* | demandé | les définitions sont relues dans le CSD |
| *Initial* | demandé | la région repart sans tenir compte du passé |

Avec `START=AUTO`, CICS choisit lui-même entre *warm* et *emergency*, selon la façon dont il s'est arrêté.

:::caution[Le piège de `GRPLIST`]
`GRPLIST` indique les listes de définitions à charger. Tu y ajoutes la tienne, on redémarre la région, et rien ne change. C'est normal : lors d'un *warm start*, CICS reprend les définitions de son **catalogue global** et ignore `GRPLIST`. Il faut installer le groupe à la main, ou faire un *cold start*.

Mais un *cold start* efface aussi la mémoire des travaux locaux restés inachevés. Ce n'est pas un simple « redémarrage propre » : la décision revient à l'équipe système.
:::

## À observer toi-même

Dans SDSF, le panneau `DA` montre les address spaces actifs. Cherche ceux dont le nom finit par `MSTR`, `DBM1` et `DIST` : tu connaîtras les sous-systèmes Db2 de la machine.

Si tu as accès à une région de test et à la transaction `CEMT` :

```text
CEMT INQUIRE SYSTEM
CEMT INQUIRE TRANSACTION(CLI1)
CEMT INQUIRE PROGRAM(CLIPGM)
```

Reste sur `INQUIRE`, qui affiche. `SET` modifie la région pour tout le monde.

## À retenir

1. Paramètres, définitions et journal : les mêmes notions reviennent dans CICS et dans Db2.
2. Définir n'est pas installer.
3. Après une panne, le journal permet de refaire ce qui était validé et d'annuler le reste.

## Sources

- [Les address spaces de Db2, IBM](https://www.ibm.com/docs/en/SSEPEK_13.0.0/intro/src/tpc/db2z_dbzinzosenvironment.html)
- [Redémarrage de Db2, lecture vers l'avant, IBM](https://www.ibm.com/docs/en/SSEPEK_13.0.0/admin/src/tpc/db2z_restartforwardlogrecovery.html)
- [Redémarrage de Db2, lecture vers l'arrière, IBM](https://www.ibm.com/docs/en/SSEPEK_13.0.0/admin/src/tpc/db2z_restartbackwardlogrecovery.html)
- [Db2 13 for z/OS: Managing Performance, pour l'écriture des logs (PDF)](https://www.ibm.com/docs/en/SSEPEK_13.0.0/pdf/db2z_13_perfbook.pdf)
- [La commande SET SYSPARM, IBM](https://www.ibm.com/docs/en/db2-for-zos/13?topic=commands-set-sysparm-db2)
- [CICS, référence des paramètres de démarrage, dont PGAIPGM (PDF)](https://www.ibm.com/docs/en/SSJL4D_6.x/pdf/sit-reference_pdf.pdf)
- [Paramètres de démarrage de CICS, IBM](https://www.ibm.com/docs/en/cics-ts/6.x?topic=regions-overriding-system-initialization-parameters-during-startup)
- [CICS Recovery and Restart Guide, version 4.2 (PDF)](https://publibfp.dhe.ibm.com/epubs/pdf/dfht2e01.pdf)
