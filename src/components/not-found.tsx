import { Page } from './tools-ui'

export function NotFound() {
  return (
    <Page>
      <h1 className="text-4xl font-headline font-bold mb-4">Page not found</h1>
      <p className="text-on-surface-variant mb-6">There is nothing at this address. It may have moved.</p>
      <a className="underline" href="/">Go to the home page</a>
    </Page>
  )
}
