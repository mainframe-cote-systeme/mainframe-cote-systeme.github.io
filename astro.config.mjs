// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// Site servi à la racine : pas de `base`. Avec un sous-dossier, il faudrait `base` et adapter les liens internes.
export default defineConfig({
	site: 'https://mainframe-cote-systeme.github.io',
	integrations: [
		starlight({
			title: 'Mainframe côté système',
			description: "Comprendre l'ingénierie système z/OS, en français, quand on vient du développement.",
			locales: { root: { label: 'Français', lang: 'fr' } },
			lastUpdated: true,
			customCss: ['./src/styles/theme.css'],
			sidebar: [
				{
					label: 'Comprendre',
					items: [
						'comprendre/ipl',
						'comprendre/vie-d-un-job',
						'comprendre/catalogue',
						'comprendre/smpe',
						'comprendre/racf',
						'comprendre/wlm',
						'comprendre/smf-rmf',
						'comprendre/reseau',
						'comprendre/cics-db2',
						'comprendre/diagnostic',
						'comprendre/disponibilite',
					],
				},
				{
					label: 'Manipuler',
					items: ['manipuler/session-tso', 'manipuler/concatenation', 'manipuler/premier-message'],
				},
				{
					label: 'Repères',
					items: ['lexique', 'a-propos', 'mentions-legales'],
				},
			],
		}),
	],
});
