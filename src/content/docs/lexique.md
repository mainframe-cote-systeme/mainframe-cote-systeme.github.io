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
| **PI** (*Performance Index*) | mesure de l'atteinte d'un objectif WLM : réel ÷ objectif pour un temps de réponse, objectif ÷ réel pour une vélocité ; au-dessus de 1, l'objectif est manqué |
| **PSA** (*Prefixed Save Area*) | zone au tout début de la mémoire, point de départ vers les blocs de contrôle |
| **RMF** (*Resource Measurement Facility*) | mesure l'usage des ressources et ce qui fait attendre les travaux |
| **SDSF** | outil de consultation des jobs, des sorties et du système |
| **Service class** | groupe de travaux qui partagent un objectif WLM |
| **SMF** (*System Management Facilities*) | journal des enregistrements d'activité de z/OS et des produits |
| **Spool** | espace disque où JES2 garde le JCL et les sorties des jobs |
| **STC** (*Started Task*) | tâche démarrée par la commande `START` |
| **TSU** (*Time Sharing User*) | session TSO, vue par JES2 |
| **Vélocité** | objectif WLM qui mesure la part d'attente d'un travail |
| **WLM** (*Workload Manager*) | gestionnaire qui répartit les ressources selon des objectifs |

## Stockage

| Terme | Sens |
|---|---|
| **Alias** | nom du catalogue maître qui renvoie vers un catalogue utilisateur |
| **EXCP** (*Execute Channel Program*) | demande d'entrée-sortie ; son décompte mesure l'activité d'un job sur ses fichiers |
| **Extent** | zone de pistes contiguës occupée par un fichier |
| **BCS** (*Basic Catalog Structure*) | partie du catalogue qui associe un nom de fichier à un volume |
| **HLQ** (*High-Level Qualifier*) | premier qualifiant d'un nom de fichier |
| **Master catalog** | catalogue maître, point d'entrée du système |
| **Routine ACS** (*Automatic Class Selection*) | règle qui attribue les classes SMS à un nouveau fichier |
| **SMS** (*Storage Management Subsystem*) | gestion automatique du stockage |
| **User catalog** | catalogue utilisateur, qui regroupe les fichiers d'un ou plusieurs HLQ |
| **VVDS** (*VSAM Volume Data Set*) | caractéristiques des fichiers VSAM et SMS d'un volume |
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
| **UMID** (*Update Modification Identifier*) | SYSMOD qui a modifié un élément depuis son dernier remplacement |
| **Target library** | bibliothèque cible, utilisée par le système |

## Réseau

| Terme | Sens |
|---|---|
| **APPLID** | nom sous lequel une application est connue de VTAM |
| **LU** (*Logical Unit*) | extrémité d'une session SNA : terminal ou application |
| **SNA** (*Systems Network Architecture*) | réseau historique d'IBM, fondé sur des noms |
| **TN3270** | service qui relie un émulateur 3270 aux applications par TCP/IP |
| **VIPA** (*Virtual IP Address*) | adresse IP qui ne dépend pas d'une carte réseau |
| **VTAM** (*Virtual Telecommunications Access Method*) | composant de z/OS qui établit les sessions SNA |

## CICS et Db2

| Terme | Sens |
|---|---|
| **Autoinstall** | création automatique d'une définition par CICS au premier usage |
| **BSDS** (*Bootstrap Data Set*) | inventaire des logs de Db2 |
| **CSD** (*CICS System Definition*) | fichier VSAM des définitions de ressources CICS |
| **DSNZPARM** | module des paramètres d'un sous-système Db2 |
| **IRLM** (*Internal Resource Lock Manager*) | gestionnaire de verrous utilisé par Db2 |
| **Région** | address space dans lequel tourne CICS |
| **SIT** (*System Initialization Table*) | table des paramètres d'une région CICS |
| **TOR, AOR, FOR** | régions CICS spécialisées : terminaux, programmes, fichiers |

## Exploitation et disponibilité

| Terme | Sens |
|---|---|
| **ARM** (*Automatic Restart Manager*) | composant de z/OS qui relance un programme tombé |
| **Coupling facility** | partition qui garde les verrous et données communs d'un Parallel Sysplex |
| **GDPS** | solution d'IBM qui surveille les copies entre sites et orchestre la bascule |
| **Ordonnanceur** | outil qui décide quand soumettre les jobs et dans quel ordre |
| **Rolling IPL** | redémarrage des systèmes d'un sysplex un par un |
| **RPO** (*Recovery Point Objective*) | quantité de données que l'on accepte de perdre |
| **RTO** (*Recovery Time Objective*) | durée d'arrêt que l'on accepte |
| **SFM** (*Sysplex Failure Management*) | gestion des systèmes du sysplex qui ne répondent plus |
| **Sysplex** | groupe de systèmes z/OS qui coopèrent |
| **WTO** (*Write To Operator*) | message envoyé à la console |
| **WTOR** (*Write To Operator with Reply*) | message de console qui attend une réponse |

## Diagnostic

| Terme | Sens |
|---|---|
| **Abend** (*Abnormal End*) | fin anormale d'un programme |
| **Code raison** | précision ajoutée à un code abend, qui distingue ses différentes causes |
| **Dump** | copie de la mémoire au moment d'une panne |
| **IPCS** (*Interactive Problem Control System*) | outil d'analyse des dumps |
| **LOGREC** | enregistrement des erreurs matérielles et de certaines erreurs logicielles |
| **OPERLOG** | journal des messages, qui peut réunir plusieurs systèmes |
| **SLIP** (*Serviceability Level Indication Processing*) | piège qui déclenche une action quand un événement se produit |
| **SVC dump** | dump demandé le plus souvent par un composant du système |
| **SYSLOG** | journal des messages de console et des commandes |
