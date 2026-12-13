import { fileURLToPath } from 'node:url'
import { blockPrivateAssets } from './server/utils/private-assets'

const sharedProfilePath = fileURLToPath(new URL('./shared/profile.ts', import.meta.url)).replace(
  /\\/g,
  '/'
)

export default defineNuxtConfig({
  buildDir: '.nuxt',

  compatibilityDate: '2025-07-15',

  devtools: { enabled: true },

  modules: ['@nuxt/ui', '@nuxt/image', '@nuxt/eslint'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0,0',
        },
      ],
    },
  },

  nitro: {
    // Never expose legacy private uploads.
    ignore: ['**/images/users/**'],

    devHandlers: [{ handler: blockPrivateAssets }],

    serverAssets: [
      {
        baseName: 'import-docs',
        dir: './docs/import',
      },
    ],

    rollupConfig: {
      plugins: [
        {
          name: 'epics-resolve-shared-profile',

          resolveId: {
            order: 'pre',

            handler(source, importer) {
              const normalizedSource = source.replace(/\\/g, '/')

              const normalizedImporter = importer?.replace(/\\/g, '/') ?? ''

              if (
                /^(?:\.\.\/)+shared\/profile\.ts$/.test(normalizedSource) &&
                normalizedImporter.includes('/dist/server/_nuxt/')
              ) {
                return sharedProfilePath
              }

              return null
            },
          },
        },
      ],
    },
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },

  typescript: {
    typeCheck: process.env.NODE_ENV !== 'production',
  },

  vite: {
    ssr: {
      noExternal: [/[/\\]shared[/\\]/],
    },

    server: {
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem}',
          '**/.git/**',
          '**/.data/**',
          '**/users/*/images/**',
          '**/*.{db,sqlite}',
          '**/*.{db,sqlite}-*',
        ],
      },
    },

    optimizeDeps: {
      include: ['better-auth/client/plugins', 'better-auth/vue', 'zod'],
    },
  },
})
