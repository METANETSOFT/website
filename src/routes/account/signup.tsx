import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthForm, safeNext } from '../../components/auth-form'
import { getMe } from '../../lib/tools-fns'

export const Route = createFileRoute('/account/signup')({
  head: () => ({ meta: [{ title: 'Create your account | METANETSOFT' }, { name: 'robots', content: 'noindex' }] }),
  validateSearch: safeNext,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    if (await getMe()) throw redirect({ href: deps.next })
  },
  component: () => <AuthForm start="signup" next={Route.useSearch().next} />,
})
