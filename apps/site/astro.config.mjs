import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://shade.ikziriv.com',
  integrations: [
    starlight({
      title: 'shadekit',
      description: 'Composable GPU shader animations for every framework.',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/Ikziriv/shadekit' },
      ],
      customCss: ['./src/styles/starlight.css'],
      components: {
        ThemeProvider: './src/components/docs/ThemeProvider.astro',
        ThemeSelect: './src/components/docs/ThemeSelect.astro',
      },
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      editLink: {
        baseUrl: 'https://github.com/Ikziriv/shadekit/edit/main/apps/site/',
      },
      sidebar: [
        { label: 'Start here', items: [{ slug: 'docs' }] },
        { label: 'Guides', items: [{ autogenerate: { directory: 'docs/guides' } }] },
        { label: 'Packages', items: [{ autogenerate: { directory: 'docs/packages' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'docs/reference' } }] },
      ],
      head: [
        { tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' } },
        { tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: true } },
        {
          tag: 'link',
          attrs: {
            href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
            rel: 'stylesheet',
          },
        },
      ],
    }),
  ],
});
