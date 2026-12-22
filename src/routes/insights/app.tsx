import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getAccounts, getProfile, getVideos } from '../../lib/tools-fns'
import { AccountBar, AppHeader, ConnectButton, ErrorText, Page, btnQuiet } from '../../components/tools-ui'

export const Route = createFileRoute('/insights/app')({
  head: () => ({ meta: [{ title: 'Your videos | METANETSOFT Insights' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const r = await getAccounts({ data: { app: 'insights' } })
    if (!r) throw redirect({ to: '/account/login', search: { next: '/insights/app' } })
    return r
  },
  component: App,
})

type Profile = Extract<Awaited<ReturnType<typeof getProfile>>, { ok: true }>['value']
type Page_ = Extract<Awaited<ReturnType<typeof getVideos>>, { ok: true }>['value']
type Video = Page_['videos'][number]
const num = (n: number) => n.toLocaleString('en-GB')
const rate = (v: Video) => (v.views ? (v.likes + v.comments + v.shares) / v.views : 0)
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { dateStyle: 'medium' })
const SORTS = { created: 'Newest', views: 'Most views', rate: 'Highest engagement' } as const

function App() {
  const { email, accounts } = Route.useLoaderData()
  const [picked, setPicked] = useState('')
  const selected = accounts.some((a) => a.id === picked) ? picked : (accounts[0]?.id ?? '')
  return (
    <Page wide>
      <AppHeader app="insights" email={email} />
      {accounts.length === 0 ? (
        <section className="max-w-xl">
          <h1 className="text-3xl font-headline font-bold mb-3">Connect your TikTok account</h1>
          <p className="text-on-surface-variant mb-6">TikTok asks you to allow METANETSOFT Insights to read your profile, your statistics and your public videos. It cannot post or change anything.</p>
          <ConnectButton app="insights" />
        </section>
      ) : (
        <>
          <AccountBar app="insights" accounts={accounts} selected={selected} onSelect={setPicked} />
          <Report key={selected} accountId={selected} />
        </>
      )}
    </Page>
  )
}

function csv(videos: Video[]) {
  const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`
  const rows = videos.map((v) => [cell(v.title), new Date(v.created).toISOString(), v.duration, v.views, v.likes, v.comments, v.shares, rate(v).toFixed(4), cell(v.url)].join(','))
  const url = URL.createObjectURL(new Blob(['﻿' + ['title,published,seconds,views,likes,comments,shares,engagement_rate,url', ...rows].join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: 'tiktok-videos.csv' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Report({ accountId }: { accountId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [videos, setVideos] = useState<Video[] | null>(null)
  const [next, setNext] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [sort, setSort] = useState<keyof typeof SORTS>('created')
  const [busy, setBusy] = useState(false)

  const load = async (cursor?: number) => {
    setBusy(true)
    const r = await getVideos({ data: { id: accountId, cursor } })
    setBusy(false)
    if (!r.ok) return setError(r.error)
    setVideos((old) => (cursor ? [...(old ?? []), ...r.value.videos] : r.value.videos))
    setNext(r.value.hasMore ? r.value.cursor : null)
  }
  useEffect(() => {
    getProfile({ data: { id: accountId } }).then((r) => (r.ok ? setProfile(r.value) : setError(r.error)))
    load()
  }, [accountId])

  const sorted = useMemo(() => [...(videos ?? [])].sort((a, b) => (sort === 'rate' ? rate(b) - rate(a) : b[sort] - a[sort])), [videos, sort])
  return (
    <>
      <ErrorText>{error}</ErrorText>
      {profile && (
        <section className="mb-12 grid lg:grid-cols-[1.2fr_1fr] gap-8 items-start">
          <div className="flex gap-5">
            {profile.avatar && <img src={profile.avatar} alt="" className="w-20 h-20 rounded-full" />}
            <div className="min-w-0">
              <h1 className="text-3xl font-headline font-bold">{profile.name}</h1>
              <p className="text-on-surface-variant">@{profile.username}{profile.verified ? ' · Verified account' : ' · Not verified'}</p>
              <p className="mt-2 whitespace-pre-line break-words">{profile.bio || 'No bio'}</p>
              {profile.link.startsWith('https://') && <a className="underline text-on-surface-variant" href={profile.link} target="_blank" rel="noreferrer">Open profile on TikTok</a>}
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4">
            {([['Followers', profile.followers], ['Following', profile.following], ['Total likes', profile.likes], ['Videos', profile.videos]] as const).map(([k, v]) => (
              <div key={k} className="border-t border-outline-variant pt-2"><dt className="text-sm text-on-surface-variant">{k}</dt><dd className="text-2xl font-headline font-bold tabular-nums">{num(v)}</dd></div>
            ))}
          </dl>
        </section>
      )}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-2xl font-headline font-bold">Your public videos</h2>
          {!!videos?.length && (
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">Sort by
                <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="bg-surface-container-high border border-outline-variant px-3 py-2">
                  {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <button className="underline cursor-pointer" onClick={() => csv(sorted)}>Download CSV</button>
            </div>
          )}
        </div>
        {!videos && !error && <p className="text-on-surface-variant">Loading your videos from TikTok…</p>}
        {videos?.length === 0 && <p className="text-on-surface-variant">This account has no public videos yet.</p>}
        {!!videos?.length && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="text-left text-sm text-on-surface-variant border-b border-outline-variant">
                  <th className="font-normal py-3">Video</th>
                  {['Views', 'Likes', 'Comments', 'Shares', 'Engagement'].map((h) => <th key={h} className="font-normal py-3 pl-6 text-right">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {sorted.map((v) => (
                  <tr key={v.id} className="border-b border-outline-variant/40">
                    <td className="py-3">
                      <a href={v.url} target="_blank" rel="noreferrer" className="flex items-center gap-4 hover:underline">
                        {v.cover && <img src={v.cover} alt="" loading="lazy" className="w-12 h-16 object-cover" />}
                        <span><span className="line-clamp-2 max-w-md">{v.title || 'No caption'}</span><span className="text-sm text-on-surface-variant">{day(v.created)} · {v.duration}s</span></span>
                      </a>
                    </td>
                    {[v.views, v.likes, v.comments, v.shares].map((n, i) => <td key={i} className="pl-6 text-right tabular-nums">{num(n)}</td>)}
                    <td className="pl-6 text-right tabular-nums text-tertiary">{(rate(v) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {next !== null && <button disabled={busy} className={`${btnQuiet} mt-6`} onClick={() => load(next)}>{busy ? 'Loading…' : 'Load more videos'}</button>}
      </section>
    </>
  )
}
