import type { ReactNode } from 'react'
import { Page, btn, btnQuiet } from './tools-ui'
import { COMPANY, COMPANY_NO, Mail } from './legal'
import { SITE_URL } from '../i18n/seo'

export interface Product {
  name: string
  headline: string
  lead: string
  appPath: string
  preview: ReactNode
  steps: [string, string][]
  features: [string, string][]
  permissions: [string, string][]
  faq: [string, string][]
}

/** Only repeats what the page itself says: a free web tool, its features and its questions. */
function productJsonLd(p: Product) {
  const url = SITE_URL + p.appPath.replace(/\/app$/, '')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication', name: p.name, url, description: p.lead,
        applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)',
        featureList: p.features.map(([t]) => t),
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'METANETSOFT', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: p.name, item: url },
        ],
      },
    ],
  }
}

export function ProductPage({ p }: { p: Product }) {
  const signup = `/account/signup?next=${encodeURIComponent(p.appPath)}`
  return (
    <Page wide>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(p)) }} />
      <section className="grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center mb-24">
        <div>
          <p className="flex items-center gap-3 font-headline font-bold text-lg mb-6">
            <img src="/app-icon.svg" alt="" width={36} height={36} className="w-9 h-9 rounded-[20%] ring-1 ring-white/20" /> {p.name}
          </p>
          <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tight leading-[1.05] mb-6 text-balance">{p.headline}</h1>
          <p className="text-lg text-on-surface-variant leading-relaxed mb-8 max-w-xl">{p.lead}</p>
          <div className="flex flex-wrap gap-3">
            <a className={btn} href={signup}>Create a free account</a>
            <a className={btnQuiet} href={p.appPath}>Sign in</a>
          </div>
        </div>
        <div>{p.preview}</div>
      </section>

      <section className="mb-24">
        <h2 className="text-3xl font-headline font-bold mb-8">How it works</h2>
        <ol className="grid md:grid-cols-3 gap-8">
          {p.steps.map(([t, d], i) => (
            <li key={t} className="border-t border-outline-variant pt-5">
              <h3 className="text-xl font-headline font-bold mb-2">{i + 1}. {t}</h3>
              <p className="text-on-surface-variant leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-24">
        <h2 className="text-3xl font-headline font-bold mb-8">What you can do</h2>
        <dl className="grid md:grid-cols-2 gap-x-12 gap-y-8">
          {p.features.map(([t, d]) => (
            <div key={t}>
              <dt className="text-lg font-semibold mb-1">{t}</dt>
              <dd className="text-on-surface-variant leading-relaxed">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mb-24">
        <h2 className="text-3xl font-headline font-bold mb-3">Permissions we ask TikTok for</h2>
        <p className="text-on-surface-variant mb-6">You see and approve these on TikTok's own screen. We never see your TikTok password.</p>
        <dl className="divide-y divide-outline-variant/40 border-y border-outline-variant/40">
          {p.permissions.map(([t, d]) => (
            <div key={t} className="grid md:grid-cols-[1fr_2fr] gap-2 py-4">
              <dt className="font-semibold">{t}</dt>
              <dd className="text-on-surface-variant">{d}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-on-surface-variant">
          Disconnect at any time in the tool or in TikTok's settings. Read our <a className="underline text-on-surface" href="/privacy">Privacy Policy</a>, <a className="underline text-on-surface" href="/terms">Terms of Service</a> and <a className="underline text-on-surface" href="/data-deletion">data deletion steps</a>.
        </p>
      </section>

      <section className="mb-20">
        <h2 className="text-3xl font-headline font-bold mb-6">Questions</h2>
        <div className="divide-y divide-outline-variant/40 border-y border-outline-variant/40">
          {p.faq.map(([q, a]) => (
            <details key={q} className="py-4">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="text-on-surface-variant mt-3 max-w-3xl leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="text-on-surface-variant">{p.name} is made and run by {COMPANY}, company no. {COMPANY_NO}, London. Support: <Mail />.</p>
    </Page>
  )
}
