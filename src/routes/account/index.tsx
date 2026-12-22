import { useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { ErrorText, Field, Page, btnQuiet } from '../../components/tools-ui'
import { deleteUser, getMe } from '../../lib/tools-fns'

export const Route = createFileRoute('/account/')({
  head: () => ({ meta: [{ title: 'Your account | METANETSOFT' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const me = await getMe()
    if (!me) throw redirect({ to: '/account/login', search: { next: '/social/app' } })
    return me
  },
  component: Account,
})

function Account() {
  const { email } = Route.useLoaderData()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Page>
      <h1 className="text-3xl font-headline font-bold mb-3">Your account</h1>
      <p className="mb-6">Signed in as {email}</p>
      <p className="flex gap-6 mb-12"><a className="underline" href="/social/app">Open Social</a><a className="underline" href="/insights/app">Open Insights</a></p>
      <h2 className="text-xl font-headline font-bold mb-2">Delete account</h2>
      <p className="text-on-surface-variant mb-5">We revoke every TikTok connection and permanently delete your account, connections and post history. Videos already on TikTok stay there. This cannot be undone.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (!window.confirm('Delete your METANETSOFT account permanently?')) return
          setBusy(true)
          const r = await deleteUser({ data: { password } })
          if (r.ok) window.location.href = '/'
          else setError(r.error)
          setBusy(false)
        }}
      >
        <Field label="Confirm with your password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorText>{error}</ErrorText>
        <button disabled={busy} className={`${btnQuiet} text-error`}>Delete my account</button>
      </form>
    </Page>
  )
}
