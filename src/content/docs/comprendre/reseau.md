---
title: Ton écran 3270 traverse deux réseaux
description: Ports, TN3270 et VTAM. Le chemin entre ton émulateur et TSO, et la méthode pour trouver où il casse.
head:
  - tag: title
    content: "Réseau z/OS : TCP/IP, TN3270, VTAM et ports | Mainframe côté système"
---

Tu ouvres ton émulateur, tu tapes une adresse, et l'écran d'accueil s'affiche. Entre les deux, tu as traversé deux réseaux conçus à des époques différentes. Le second n'utilise même pas d'adresses IP.

## Le problème : deux façons de se trouver

**TCP/IP** relie des **adresses**. Pour joindre un service, il faut une machine et un numéro de port.

**SNA**, le réseau historique du mainframe, relie des **noms**. On demande « TSO » ou « CICSPROD », et le système s'occupe du reste. Sous z/OS, c'est **VTAM** qui joue ce rôle de standardiste.

TSO et CICS ont été bâtis avec des terminaux connus de VTAM. Ton PC, lui, parle TCP/IP. Il faut donc un traducteur : le serveur **TN3270**.

## Le chemin complet

```text
Émulateur 3270
     │   TCP/IP : adresse + port
     ▼
Tâche démarrée TCPIP        la pile réseau
     │
     ▼
Serveur TN3270              te prête un nom de terminal, par exemple TCP00042
     │   VTAM : nom vers nom
     ▼
TSO ou CICS                 voit un terminal, pas une adresse IP
```

Dans le vocabulaire de VTAM, chaque extrémité est une **LU** (*Logical Unit*). Une application comme CICS se déclare auprès de VTAM avec un nom, l'**APPLID**. C'est lui que tu tapes dans `LOGON APPLID(CICSPROD)`.

## La pile réseau est un programme

Sous z/OS, TCP/IP est une **tâche démarrée**, souvent nommée `TCPIP`. Elle a son address space, sa procédure et son fichier de paramètres, désigné par le DD `PROFILE`.

On y trouve notamment :

- les interfaces réseau et leurs adresses ;
- les routes ;
- les ports réservés.

## Réserver un port

Un port est un numéro de porte. Le profil peut dire à qui elle appartient :

```text
PORT
    23   TCP TN3270
  5100   TCP DB2PDIST
  8080   TCP CICSPROD
```

La dernière colonne est un **nom de job**. Seul un job portant ce nom peut utiliser le port.

Sans réservation, un port est en général ouvert au premier qui le demande. Tant que tout va bien, cela ne se voit pas. Puis CICS s'arrête pour maintenance, un autre programme prend le 8080, et CICS ne peut plus l'ouvrir en revenant.

D'où une vérification simple, qui consiste à comparer deux listes :

| Situation | Lecture |
|---|---|
| réservé et en écoute | normal |
| réservé, personne n'écoute | service arrêté, ou vieille réservation oubliée |
| en écoute, non réservé | le port peut être pris par un autre au prochain redémarrage |

## Lire une connexion

| État | Sens |
|---|---|
| `Listen` | un programme attend des visiteurs sur ce port |
| `Establsh` | une conversation est en cours |

Pour savoir qui a appelé qui, regarde les numéros de port. Le port **fixe et connu** est côté serveur. Le grand numéro, attribué au hasard pour la durée de l'échange, est côté client.

## Si une carte réseau tombe

Une adresse attachée à une seule carte disparaît avec elle. z/OS propose donc la **VIPA** (*Virtual IP Address*), une adresse portée par le système et non par une carte. Tant qu'il reste un chemin, elle répond.

Deux étapes de plus existent dans un sysplex :

- la **VIPA dynamique**, qui peut passer d'un système à un autre ;
- le **Sysplex Distributor**, qui répartit les nouvelles connexions entre plusieurs systèmes.

## « L'application n'arrive plus à joindre Db2 »

Le message d'erreur côté client est souvent vague. Remonte le chemin dans l'ordre :

1. **Le service écoute-t-il ?** Cherche le port en `Listen`, et sous le bon nom de job.
2. **Le port est-il tenu par un autre ?** Compare avec les réservations.
3. **La pile et l'interface sont-elles actives ?** Si d'autres services répondent, oui.
4. **Est-ce un refus de sécurité ?** Des profils RACF de la classe `SERVAUTH` peuvent interdire un port ou une zone réseau.
5. **Est-ce avant le mainframe ?** Un pare-feu peut bloquer sans que z/OS voie passer quoi que ce soit.

Une distinction fait gagner du temps. Une connexion **refusée tout de suite** signifie souvent que la machine répond, mais que personne n'écoute. Une connexion qui **expire** fait plutôt penser à un pare-feu ou à une route.

## À observer toi-même

Les adresses du système :

```text
TSO NETSTAT HOME
```

À qui le port 23 est réservé :

```text
TSO NETSTAT PORTLIST (PORT 23
```

L'absence de parenthèse fermante est normale. Sous z/OS UNIX, les équivalents sont `netstat -h` et `netstat -o`.

Évite d'afficher toutes les connexions d'un gros système : la liste peut être très longue.

:::note[Et si tu obtiens un abend S306 ?]
Tu n'as rien cassé. Le programme a été trouvé, mais z/OS a refusé de le charger. Regarde le **code raison** dans la log de ta session TSO, avec SDSF :

- `30` : le programme est protégé par RACF, et tu n'y as pas droit. Un message `ICH408I` avec `CL(PROGRAM)` le confirme ;
- `0C` : une bibliothèque de ta session n'est pas autorisée APF.

Dans le premier cas, c'est un choix du site. La commande z/OS UNIX est un autre programme, avec ses propres contrôles : elle peut rester ouverte.
:::

Pour connaître le nom de terminal que TN3270 t'a prêté, ce petit REXX suffit :

```text title="TERMINAL (REXX)"
/* REXX */
say 'Mon terminal :' sysvar('SYSTERMID')
```

Reconnecte-toi et relance-le : le nom peut changer.

## À retenir

1. TCP/IP relie des adresses, VTAM relie des noms, et TN3270 fait le pont.
2. Un port se réserve pour un nom de job. Sans cela, un autre programme peut le prendre.
3. Pour une panne, commence par la question la plus simple : est-ce que quelqu'un écoute ?

## Sources

- [L'instruction PORT, IBM](https://www.ibm.com/docs/en/zos/3.2.0?topic=statements-port-statement)
- [La commande NETSTAT, IBM](https://www.ibm.com/docs/en/zos/3.1.0?topic=commands-netstat-command)
- [z/OS Communications Server: IP Configuration Guide, pour le contrôle d'accès à Netstat (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/halz002_v3r2.pdf)
- [z/OS MVS System Codes, pour les codes raison de S306 (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/ieah700_v3r1.pdf)
- [Configurer VTAM pour le serveur TN3270E, IBM](https://www.ibm.com/support/pages/how-does-vtam-need-be-configured-support-tn3270e-server)
- [z/OS Communications Server: IP Configuration Reference (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.2.0/pdf/halz001_v3r2.pdf)
