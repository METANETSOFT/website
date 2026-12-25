import { createFileRoute, notFound, redirect } from '@tanstack/react-router'
import { Home } from '../components/home'
import { homePath, localeFromSegment } from '../i18n/seo'

export const Route = createFileRoute('/$lang')({
  beforeLoad: ({ params }) => {
    const locale = localeFromSegment(params.lang)
    if (!locale) throw notFound()
    const path = homePath(locale)
    if (path !== `/${params.lang}`) throw redirect({ href: path, statusCode: 301 })
  },
  component: Home,
})
