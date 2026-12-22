import { createFileRoute, redirect } from '@tanstack/react-router'

// The former single-account panel was replaced by METANETSOFT Social.
export const Route = createFileRoute('/tiktok/publisher')({
  beforeLoad: () => {
    throw redirect({ to: '/social' })
  },
})
