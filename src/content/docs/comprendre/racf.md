---
title: Lire un refus RACF
description: Utilisateur, ressource, niveau. Comment RACF décide, et comment comprendre un message ICH408I.
head:
  - tag: title
    content: "RACF : comprendre un refus et le message ICH408I | Mainframe côté système"
---

Ton job s'arrête en `S913` et la log affiche `ICH408I`. Côté développeur, c'est un mur. Côté système, c'est une réponse précise, avec tout ce qu'il faut pour comprendre.

## Le problème : décider vite et partout

À chaque ouverture de fichier, il faut décider si l'utilisateur en a le droit. Si chaque produit le faisait à sa manière, personne ne pourrait dire qui a accès à quoi.

z/OS confie donc la décision à un **gestionnaire de sécurité** unique. **RACF** est celui d'IBM. D'autres existent, comme ACF2 et Top Secret, avec leurs propres règles.

## Trois éléments, une décision

- **Qui ?** un utilisateur et ses groupes.
- **Quoi ?** une ressource, couverte par un **profil**.
- **Combien ?** un niveau d'accès.

| Niveau | Pour un fichier |
|---|---|
| `NONE` | aucun accès |
| `READ` | lire |
| `UPDATE` | lire et écrire |
| `CONTROL` | pour VSAM, accéder aussi au niveau des intervalles de contrôle |
| `ALTER` | tout, y compris supprimer et renommer |

`EXECUTE` existe aussi : il permet de lancer un programme sans pouvoir le lire.

## Le profil

Un profil contient une règle d'accès. Il peut être **discret**, pour une seule ressource, ou **générique**, pour toutes celles qui correspondent à un modèle comme `PROD.CLIENTS.**`.

RACF retient **un seul profil** : le discret s'il existe, sinon le générique le plus précis. Les règles des autres profils ne s'ajoutent pas.

Ainsi, avec `PROD.**` et `PROD.CLIENTS.**`, seul le second compte pour `PROD.CLIENTS.FICHIER`, même s'il est plus restrictif.

## L'ordre des questions

Une fois le profil choisi, RACF suit cet ordre, présenté ici de façon simplifiée :

1. Le premier qualifiant du fichier est-il ton user ID ? Si oui, **accès accordé**.
2. Ton **user ID** est-il dans la liste d'accès ? Si oui, c'est ce niveau qui compte.
3. Un de tes **groupes** y est-il ? Si oui, c'est ce niveau qui compte. Quand RACF examine tous tes groupes, il retient le plus élevé.
4. Sinon, y a-t-il une entrée `ID(*)`, valable pour tout utilisateur défini dans RACF ?
5. Sinon, l'accès par défaut, l'**UACC**, suffit-il ?

:::caution[Le piège de l'entrée individuelle]
Ton groupe a `UPDATE`, mais quelqu'un t'a ajouté nommément avec `READ`. Résultat : tu n'as que `READ`. L'entrée individuelle est examinée en premier, et RACF ne va pas voir le groupe.
:::

C'est une raison de plus de donner les droits à des groupes plutôt qu'à des personnes.

## Lire un `ICH408I`

Voici un exemple fictif :

```text
ICH408I USER(DEV01   ) GROUP(DEVCOB  ) NAME(DEVELOPPEUR 01      )
  PROD.CLIENTS.FICHIER CL(DATASET ) VOL(PRD042)
  INSUFFICIENT ACCESS AUTHORITY
  FROM PROD.CLIENTS.** (G)
  ACCESS INTENT(UPDATE )  ACCESS ALLOWED(READ   )
```

| Élément | Lecture |
|---|---|
| `USER`, `GROUP` | qui a demandé ; pour un batch, l'utilisateur sous lequel il s'exécute |
| `CL(DATASET)` | la classe, donc le type de ressource |
| `FROM … (G)` | le profil qui a décidé ; `(G)` signifie générique |
| `ACCESS INTENT` | le niveau demandé |
| `ACCESS ALLOWED` | le niveau accordé |

Ici, `DEV01` voulait écrire et n'a que le droit de lire. Transmets le message **en entier** à l'équipe sécurité : il contient déjà les réponses à ses premières questions.

## « On m'a donné le droit, mais ça ne marche pas »

Pour un profil générique, ta session peut garder en mémoire l'ancienne version de la règle. Deux moyens d'obtenir la nouvelle :

- te déconnecter, puis te reconnecter ;
- relire le profil avec `LISTDSD`, comme ci-dessous.

L'administrateur peut aussi rafraîchir les profils pour tout le système.

## À observer toi-même

Ton profil, tes groupes et tes attributs :

```text
TSO LISTUSER
```

Le profil générique qui protège un fichier :

```text
TSO LISTDSD DA('MONUSER.JCL') GENERIC
```

Selon tes droits, la seconde commande peut masquer la liste d'accès ou être refusée.

## Trois pouvoirs séparés

RACF distingue trois attributs, pour éviter qu'une seule personne puisse tout faire sans contrôle :

- **SPECIAL** : gérer les utilisateurs et les profils ;
- **OPERATIONS** : accéder à de nombreux fichiers pour les opérations de stockage, sauf si une entrée de la liste d'accès le limite ;
- **AUDITOR** : décider de ce qui est tracé et consulter les réglages d'audit.

## À retenir

1. Un seul profil décide : le plus précis.
2. L'entrée individuelle passe avant celle du groupe, même si elle est plus faible.
3. Un `ICH408I` donne l'utilisateur, le profil, le niveau demandé et le niveau accordé.

## Sources

- [z/OS RACF Security Administrator's Guide (PDF)](https://www.ibm.com/docs/en/SSLTBW_3.1.0/pdf/icha700_v3r1.pdf)
- [Un message ICH408I expliqué, IBM](https://www.ibm.com/docs/en/cics-ts/6.x?topic=incorrectly-racf-message-ich408i)
