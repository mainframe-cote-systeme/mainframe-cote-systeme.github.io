# Mainframe côté système

Site statique (Astro Starlight) sur l'ingénierie système z/OS, en français.

| Commande | Effet |
|---|---|
| `npm run dev` | aperçu local sur http://localhost:4321 |
| `npm run build` | génère le site dans `dist/` |
| `npm run liens` | après `build`, vérifie les liens internes et externes |

Les articles sont dans `src/content/docs/`. Le menu se règle dans `astro.config.mjs`.

## Règles éditoriales

- Uniquement de la technique : rien sur l'auteur ni sur un employeur.
- Aucun user ID, aucune adresse IP, aucun relevé brut d'un système réel. Les exemples utilisent des noms fictifs.
- Chaque affirmation technique est vérifiée dans la documentation IBM, citée en fin d'article.
- Une commande à copier est seule dans son bloc, sans commentaire sur la même ligne.
- `title` est le titre affiché ; `head` contient le titre destiné aux moteurs de recherche.
- Pas de lien vers la plateforme IBM Z Xplore, ni de contenu de ses exercices ou de son système.

## Publication

Chaque `git push` sur `main` lance `.github/workflows/deploy.yml`, qui compile et publie le site sur GitHub Pages. Dans le dépôt : Settings > Pages > Source = « GitHub Actions ».

L'adresse est définie par `site` dans `astro.config.mjs` et dans `public/robots.txt`.
