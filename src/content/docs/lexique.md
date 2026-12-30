---
title: Lexique
description: Les termes anglais de l'ingénierie système z/OS et leur sens en français.
---

Sur le terrain, on emploie presque toujours le terme anglais. Ce lexique couvre les mots utilisés dans les articles.

## Démarrage et paramétrage

| Terme | Sens |
|---|---|
| **APF** (*Authorized Program Facility*) | mécanisme qui désigne les bibliothèques dont les programmes peuvent obtenir des privilèges système |
| **HMC** (*Hardware Management Console*) | console de la machine physique, d'où l'on lance l'IPL |
| **IODF** (*I/O Definition File*) | fichier qui décrit la configuration matérielle d'entrées-sorties |
| **IPL** (*Initial Program Load*) | démarrage de z/OS |
| **LNKLST** | liste de bibliothèques où z/OS cherche un programme sans `STEPLIB` |
| **LOADPARM** | les 8 caractères saisis pour orienter l'IPL |
| **LPA** (*Link Pack Area*) | zone de mémoire commune où des programmes sont chargés une fois pour tous |
| **LPAR** (*Logical Partition*) | partition d'une machine physique, qui exécute son propre système |
| **PARMLIB** | bibliothèques des paramètres du système |
| **PROCLIB** | bibliothèques des procédures JCL cataloguées |
| **Sysres** | volume qui contient le système et sur lequel on fait l'IPL |

## Exécution

| Terme | Sens |
|---|---|
| **Address space** | espace de mémoire virtuelle propre à un job, une tâche démarrée ou une session TSO |
| **ASCB** (*Address Space Control Block*) | bloc de contrôle qui décrit un address space |
| **ASID** (*Address Space Identifier*) | numéro d'un address space |
| **Initiator** | address space qui prend les jobs batch en file d'attente et les exécute |
| **JES2** (*Job Entry Subsystem 2*) | sous-système qui reçoit les jobs, les met en file et gère leurs sorties |
| **Classe** (de job) | catégorie qui détermine quels initiators peuvent prendre le job |
| **Logon proc** | procédure JCL exécutée à l'ouverture d'une session TSO |
| **PSA** (*Prefixed Save Area*) | zone au tout début de la mémoire, point de départ vers les blocs de contrôle |
| **SDSF** | outil de consultation des jobs, des sorties et du système |
| **Spool** | espace disque où JES2 garde le JCL et les sorties des jobs |
| **STC** (*Started Task*) | tâche démarrée par la commande `START` |
| **TSU** (*Time Sharing User*) | session TSO, vue par JES2 |
| **WLM** (*Workload Manager*) | gestionnaire qui répartit les ressources selon des objectifs |

## Stockage

| Terme | Sens |
|---|---|
| **Alias** | nom du catalogue maître qui renvoie vers un catalogue utilisateur |
| **Extent** | zone de pistes contiguës occupée par un fichier |
| **HLQ** (*High-Level Qualifier*) | premier qualifiant d'un nom de fichier |
| **Master catalog** | catalogue maître, point d'entrée du système |
| **Routine ACS** (*Automatic Class Selection*) | règle qui attribue les classes SMS à un nouveau fichier |
| **SMS** (*Storage Management Subsystem*) | gestion automatique du stockage |
| **User catalog** | catalogue utilisateur, qui regroupe les fichiers d'un ou plusieurs HLQ |
| **VTOC** (*Volume Table Of Contents*) | table des fichiers présents sur un volume |

## Sécurité

| Terme | Sens |
|---|---|
| **Access list** | liste des utilisateurs et des groupes autorisés par un profil |
| **Profil discret** | règle RACF pour une seule ressource |
| **Profil générique** | règle RACF pour toutes les ressources d'un même modèle de nom |
| **RACF** (*Resource Access Control Facility*) | gestionnaire de sécurité d'IBM pour z/OS |
| **UACC** (*Universal Access*) | niveau d'accès par défaut d'un profil |

## Maintenance logicielle

| Terme | Sens |
|---|---|
| **ACCEPT** | intègre un SYSMOD à la copie de référence |
| **APAR** (*Authorized Program Analysis Report*) | description d'un défaut reconnu par IBM |
| **APPLY** | installe un SYSMOD dans les bibliothèques cibles |
| **CSI** (*Consolidated Software Inventory*) | inventaire de SMP/E, dans un KSDS VSAM |
| **DLIB** (*Distribution Library*) | bibliothèque de référence, qui sert aux retours en arrière |
| **FMID** (*Function Modification Identifier*) | identifiant d'un produit ou d'une fonction |
| **PTF** (*Program Temporary Fix*) | correctif officiel |
| **RECEIVE** | enregistre un SYSMOD sans l'installer |
| **RESTORE** | retire un SYSMOD appliqué mais pas encore accepté |
| **RMID** (*Replacement Modification Identifier*) | dernier SYSMOD qui a remplacé un élément |
| **SYSMOD** (*System Modification*) | tout paquet que SMP/E sait traiter |
| **Target library** | bibliothèque cible, utilisée par le système |
