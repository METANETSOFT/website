import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthForm, safeNext } from '../../components/auth-form'
import { getMe } from '../../lib/tools-fns'

export const Route = createFileRoute('/account/login')({
  head: () => ({ meta: [{ title: 'Sign in | METANETSOFT' }, { name: 'robots', content: 'noindex' }] }),
  validateSearch: safeNext,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    if (await getMe()) throw redirect({ href: deps.next })
  },
  component: () => <AuthForm start="login" next={Route.useSearch().next} />,
})
