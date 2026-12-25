import { createFileRoute, redirect } from '@tanstack/react-router'
import { Home } from '../components/home'
import { detectLocale } from '../i18n/server'
import { homePath, localeFromSegment } from '../i18n/seo'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ search, location }) => {
    // Old language addresses (/?locale=de) moved to /de for good.
    const old = (search as Record<string, unknown>).locale
    if (old !== undefined) {
      throw redirect({ href: homePath(localeFromSegment(String(old)) ?? 'en'), statusCode: 301 })
    }
    // Visitors who prefer another language go to its address. Crawlers send no
    // language, so they always read English here.
    const preferred = await detectLocale()
    if (preferred !== 'en') {
      throw redirect({ href: homePath(preferred) + location.searchStr, statusCode: 302 })
    }
  },
  component: Home,
})
