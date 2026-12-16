import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://vaelway.com',
  integrations: [starlight({
    title: 'Vaelway',
    disable404Route: true,
    favicon: '/favicon.svg',
    logo: { src: './public/favicon.svg', replacesTitle: false },
    customCss: ['./src/site.css'],
    expressiveCode: false,
    components: {
      ThemeProvider: './src/components/ThemeProvider.astro',
      ThemeSelect: './src/components/ThemeSelect.astro',
      Hero: './src/components/Hero.astro',
    },
    social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/vaelworks/vaelway' }],
    sidebar: [
      { label: 'Getting started', items: ['getting-started/install', 'getting-started/quickstart', 'guides/configuration'] },
      { label: 'Routing & TLS', items: ['guides/docker-labels', 'guides/database-tls', 'guides/acme-certificates'] },
      { label: 'Operations', items: ['guides/blue-green-deployments', 'guides/admin-dashboard-auth', 'guides/benchmarks'] },
      { label: 'Development & reference', items: ['guides/embedding-rust', 'reference/cli'] },
    ],
  })],
});
