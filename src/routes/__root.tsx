import {
  HeadContent,
  Scripts,
  useLocation,
  createRootRoute,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import appCss from '../styles.css?url'
import { I18nProvider, textAt } from '../i18n/react'
import { dictFor } from '../i18n/all'
import { detectLocale } from '../i18n/server'
import { SITE_URL, homePath, homeTitle, localeFromPath } from '../i18n/seo'
import { isRTL, LOCALE_CONFIGS, SUPPORTED_LOCALES } from '../i18n/locales'
import { ADDRESS_PARTS, COMPANY, COMPANY_NO, CONTACT } from '../components/legal'
import { NotFound } from '../components/not-found'
import type { LocaleCode } from '../i18n/types'

const absolute = (path: string) => `${SITE_URL}${path}`

export const Route = createRootRoute({
  loader: async ({ location }) => ({
    // A language address decides on its own; other pages follow the visitor.
    locale: localeFromPath(location.pathname) ?? (await detectLocale()),
  }),
  notFoundComponent: NotFound,
  head: ({ loaderData }) => {
    const locale = (loaderData?.locale ?? 'en') as LocaleCode
    const dict = dictFor(locale)
    const title = homeTitle(locale)
    const description = textAt(dict, 'meta.pageDescription')
    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { title },
        { name: 'description', content: description },
        { name: 'robots', content: 'index, follow, max-image-preview:large' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Metanetsoft' },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:locale', content: locale.replace('-', '_') },
        { property: 'og:image', content: `${SITE_URL}/og-image.png` },
        { property: 'og:image:type', content: 'image/png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: `${SITE_URL}/og-image.png` },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
      ],
      links: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', type: 'image/svg+xml', href: '/app-icon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'stylesheet', href: appCss },
        { rel: 'preload', href: '/fonts/space-grotesk-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
      ],
    }
  },
  shellComponent: RootDocument,
})

const ORG_ID = `${SITE_URL}/#organization`
const ORG_JSONLD = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'METANETSOFT',
  legalName: COMPANY,
  url: absolute('/'),
  logo: { '@type': 'ImageObject', url: absolute('/icon-512.png'), width: 512, height: 512 },
  image: absolute('/og-image.png'),
  email: CONTACT,
  identifier: { '@type': 'PropertyValue', propertyID: 'Companies House', value: COMPANY_NO },
  address: { '@type': 'PostalAddress', ...ADDRESS_PARTS },
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT },
  areaServed: 'Worldwide',
  sameAs: ['https://github.com/METANETSOFT', 'https://www.linkedin.com/company/122004088/'],
}

/** Structured data of the home page, in the language of the page. */
function homeJsonLd(locale: LocaleCode) {
  const dict = dictFor(locale)
  const description = textAt(dict, 'meta.pageDescription')
  const url = absolute(homePath(locale))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { ...ORG_JSONLD, description },
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'METANETSOFT', url: absolute('/'), publisher: { '@id': ORG_ID }, inLanguage: SUPPORTED_LOCALES },
      { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: homeTitle(locale), description, inLanguage: locale, isPartOf: { '@id': `${SITE_URL}/#website` }, about: { '@id': ORG_ID } },
      ...['ai', 'web', 'mobile'].map((s) => ({
        '@type': 'Service', name: textAt(dict, `services.${s}.title`), description: textAt(dict, `services.${s}.description`), provider: { '@id': ORG_ID }, areaServed: 'Worldwide', inLanguage: locale,
      })),
    ],
  }
}

function RootDocument({ children }: { children: ReactNode }) {
  const { locale } = Route.useLoaderData()
  const code = locale as LocaleCode
  const path = useLocation({ select: (l) => l.pathname.replace(/(.)\/$/, '$1') })
  const isHome = localeFromPath(path) !== null
  const url = absolute(path)
  const jsonLd = isHome ? homeJsonLd(code) : { '@context': 'https://schema.org', ...ORG_JSONLD }
  return (
    <html lang={code} dir={isRTL(code) ? 'rtl' : 'ltr'}>
      <head>
        <HeadContent />
        <link rel="canonical" href={url} />
        <meta property="og:url" content={url} />
        {isHome && <link rel="alternate" hrefLang="x-default" href={absolute('/')} />}
        {isHome &&
          SUPPORTED_LOCALES.map((c) => (
            <link key={c} rel="alternate" hrefLang={LOCALE_CONFIGS[c].code} href={absolute(homePath(c))} />
          ))}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <I18nProvider locale={code} dict={dictFor(code)}>
          {children}
        </I18nProvider>
        <Toaster position="top-center" richColors />
        <Scripts />
      </body>
    </html>
  )
}
