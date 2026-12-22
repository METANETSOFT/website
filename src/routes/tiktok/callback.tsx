import { createFileRoute, redirect } from '@tanstack/react-router'
import { Page } from '../../components/tools-ui'
import { finishConnect } from '../../lib/tools-fns'

// OAuth redirect target of METANETSOFT Social and METANETSOFT Insights.
export const Route = createFileRoute('/tiktok/callback')({
  head: () => ({ meta: [{ title: 'TikTok connection | METANETSOFT' }, { name: 'robots', content: 'noindex' }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    // The router parses numeric-looking values as numbers, so convert them back.
    code: s.code === undefined ? undefined : String(s.code),
    state: s.state === undefined ? undefined : String(s.state),
    error: s.error === undefined ? undefined : String(s.error),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    if (!deps.state) return { error: '' }
    const r = await finishConnect({ data: deps })
    if (r.ok) throw redirect({ href: `/${r.value}/app` })
    return { error: r.error }
  },
  component: Callback,
})

function Callback() {
  const { error } = Route.useLoaderData()
  return (
    <Page>
      <h1 className="text-3xl font-headline font-bold mb-3">{error ? 'TikTok was not connected' : 'TikTok connection'}</h1>
      <p className="text-on-surface-variant mb-6">{error || 'TikTok sends you to this page after you approve a connection. Open one of the tools to start.'}</p>
      <p className="flex gap-6"><a className="underline" href="/social/app">Open Social</a><a className="underline" href="/insights/app">Open Insights</a></p>
    </Page>
  )
}
