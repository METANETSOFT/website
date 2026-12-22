import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { getAccounts, getCreator, getPosts, getPostStatus, publishVideo } from '../../lib/tools-fns'
import { AccountBar, AppHeader, Check, ConnectButton, ErrorText, Page, btn, btnQuiet, card, field } from '../../components/tools-ui'

export const Route = createFileRoute('/social/app')({
  head: () => ({ meta: [{ title: 'Post a video | METANETSOFT Social' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const r = await getAccounts({ data: { app: 'social' } })
    if (!r) throw redirect({ to: '/account/login', search: { next: '/social/app' } })
    return r
  },
  component: App,
})

const PRIVACY: Record<string, string> = { PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me', DRAFT: 'Draft' }
const DONE = ['PUBLISH_COMPLETE', 'FAILED', 'SEND_TO_USER_INBOX']
const statusText = (s: string) => (s === 'PUBLISH_COMPLETE' ? 'Posted to TikTok' : s === 'SEND_TO_USER_INBOX' ? 'Draft waiting in your TikTok inbox' : s === 'FAILED' ? 'Not posted' : 'TikTok is processing')
type Creator = Extract<Awaited<ReturnType<typeof getCreator>>, { ok: true }>['value']
type Post = Extract<Awaited<ReturnType<typeof getPosts>>, { ok: true }>['value'][number]

function App() {
  const { email, accounts } = Route.useLoaderData()
  const [picked, setPicked] = useState('')
  const selected = accounts.some((a) => a.id === picked) ? picked : (accounts[0]?.id ?? '')
  return (
    <Page wide>
      <AppHeader app="social" email={email} />
      {accounts.length === 0 ? (
        <section className="max-w-xl">
          <h1 className="text-3xl font-headline font-bold mb-3">Connect your TikTok account</h1>
          <p className="text-on-surface-variant mb-6">TikTok asks you to allow METANETSOFT Social to read your profile info, so you can see which account is connected, and to post the videos you choose here.</p>
          <ConnectButton app="social" />
        </section>
      ) : (
        <>
          <AccountBar app="social" accounts={accounts} selected={selected} onSelect={setPicked} />
          <Workspace key={selected} accountId={selected} />
        </>
      )}
    </Page>
  )
}

function Workspace({ accountId }: { accountId: string }) {
  const [creator, setCreator] = useState<Creator | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  const loadPosts = useCallback(async () => {
    const r = await getPosts({ data: { id: accountId } })
    if (r.ok) setPosts(r.value)
  }, [accountId])
  useEffect(() => {
    loadPosts()
    getCreator({ data: { id: accountId } }).then((r) => (r.ok ? setCreator(r.value) : setError(r.error)))
  }, [accountId, loadPosts, round])

  // Keep asking TikTok until every post has a final result.
  const pending = posts.filter((p) => !DONE.includes(p.status)).map((p) => p.id).join()
  useEffect(() => {
    if (!pending) return
    const poll = async () => {
      await Promise.all(pending.split(',').map((id) => getPostStatus({ data: { id } })))
      await loadPosts()
    }
    const timer = setInterval(poll, 5000)
    return () => clearInterval(timer)
  }, [pending, loadPosts])

  return (
    <>
      <ErrorText>{error}</ErrorText>
      {!creator && !error && <p className="text-on-surface-variant">Loading your TikTok settings…</p>}
      {creator && <Composer key={round} accountId={accountId} creator={creator} onPosted={loadPosts} onAgain={() => setRound((n) => n + 1)} />}
      <section className="mt-14">
        <h2 className="text-2xl font-headline font-bold mb-4">Recent posts from here</h2>
        {posts.length === 0 ? (
          <p className="text-on-surface-variant">Videos you post with METANETSOFT Social will be listed here.</p>
        ) : (
          <ul className="divide-y divide-outline-variant/40 border-y border-outline-variant/40">
            {posts.map((p) => (
              <li key={p.id} className="py-4 flex flex-wrap justify-between gap-x-8 gap-y-1">
                <span className="min-w-0 break-words max-w-2xl">{p.caption || (p.privacy === 'DRAFT' ? 'Video sent as a draft' : 'No caption')}</span>
                <span className="text-sm text-on-surface-variant">
                  <span className={p.status === 'FAILED' ? 'text-error' : DONE.includes(p.status) ? 'text-tertiary' : ''}>{statusText(p.status)}{p.reason && ` (${p.reason})`}</span>
                  {' · '}{PRIVACY[p.privacy] ?? p.privacy}{' · '}{new Date(p.created).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function Composer({ accountId, creator, onPosted, onAgain }: { accountId: string; creator: Creator; onPosted: () => Promise<void>; onAgain: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [duration, setDuration] = useState(0)
  const [draft, setDraft] = useState(false)
  const [caption, setCaption] = useState('')
  const [privacy, setPrivacy] = useState('')
  const [allowComment, setAllowComment] = useState(false)
  const [allowDuet, setAllowDuet] = useState(false)
  const [allowStitch, setAllowStitch] = useState(false)
  const [disclose, setDisclose] = useState(false)
  const [yourBrand, setYourBrand] = useState(false)
  const [branded, setBranded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [postId, setPostId] = useState('')
  const [error, setError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const tooLong = duration > creator.maxDurationSec
  const tooBig = !!file && file.size > 64 * 1024 * 1024
  const discloseIncomplete = disclose && !yourBrand && !branded
  const canPost = !!file && duration > 0 && !tooLong && !tooBig && !busy && (draft || (!!privacy && !discloseIncomplete && !(branded && privacy === 'SELF_ONLY')))
  const policy = (href: string, text: string) => <a className="underline text-on-surface" href={href} target="_blank" rel="noreferrer">{text}</a>

  if (postId)
    return (
      <div className={card} role="status">
        <h1 className="text-2xl font-headline font-bold mb-2">Sent to TikTok</h1>
        <p className="text-on-surface-variant mb-5">{draft ? `Open TikTok on your phone as ${creator.nickname} and tap the notification in your inbox to edit and post the video.` : `It may take a few minutes for the video to be processed and appear on ${creator.nickname}'s profile.`} The result shows in the list below.</p>
        <button className={btnQuiet} onClick={onAgain}>Post another video</button>
      </div>
    )

  return (
    <div className="grid md:grid-cols-[280px_1fr] gap-10">
      <div>
        <div className="aspect-[9/16] bg-black border border-outline-variant/50 flex items-center justify-center">
          {preview ? (
            <video src={preview} controls playsInline className="w-full h-full object-contain" onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)} onError={() => setError('Your browser cannot read this video. Try an MP4 file.')} />
          ) : (
            <button className={btn} onClick={() => picker.current?.click()}>Choose a video</button>
          )}
        </div>
        <input ref={picker} type="file" aria-label="Video file" accept="video/mp4,video/quicktime" className="sr-only" onChange={(e) => { if (!e.target.files?.[0]) return; setFile(e.target.files[0]); setDuration(0); setError('') }} />
        {file && <button className="mt-3 underline text-on-surface-variant cursor-pointer" onClick={() => picker.current?.click()}>Choose another video</button>}
        <p className="text-sm text-on-surface-variant mt-3">MP4 or MOV, up to 64 MB and {Math.floor(creator.maxDurationSec / 60)} minutes.</p>
        {tooLong && <ErrorText>This video is longer than the {creator.maxDurationSec} seconds this account can post.</ErrorText>}
        {tooBig && <ErrorText>This file is larger than 64 MB.</ErrorText>}
      </div>

      <div className="grid gap-6 content-start max-w-2xl">
        <div className="flex items-center gap-4">
          {creator.avatar && <img src={creator.avatar} alt="" className="w-14 h-14 rounded-full" />}
          <div>
            <p className="text-sm text-on-surface-variant">Posting to</p>
            <h1 className="text-xl font-headline font-bold">{creator.nickname}</h1>
            {creator.username && <p className="text-sm text-on-surface-variant">@{creator.username}</p>}
          </div>
        </div>

        <fieldset>
          <legend className="font-semibold mb-2">How do you want to post?</legend>
          <div className="grid sm:grid-cols-2 gap-3">
            {([[false, 'Post now', 'Set the caption and audience here and publish to your profile.'], [true, 'Finish in the TikTok app', 'Send a draft to your TikTok inbox to add music or effects there.']] as const).map(([v, title, text]) => (
              <label key={title} className={`flex gap-3 border p-4 cursor-pointer ${draft === v ? 'border-tertiary' : 'border-outline-variant/60'}`}>
                <input type="radio" name="how" checked={draft === v} onChange={() => setDraft(v)} className="w-5 h-5 shrink-0 accent-tertiary" />
                <span><b className="block">{title}</b><span className="text-sm text-on-surface-variant">{text}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        {!draft && <>
        <label className="block">
          <span className="block font-semibold mb-2">Caption</span>
          <textarea value={caption} maxLength={2200} rows={4} onChange={(e) => setCaption(e.target.value)} className={field} />
          <span className="block text-sm text-on-surface-variant mt-1">{caption.length} of 2,200 characters</span>
        </label>

        <label className="block">
          <span className="block font-semibold mb-2">Who can view this video</span>
          <select value={privacy} onChange={(e) => setPrivacy(e.target.value)} className={field}>
            <option value="" disabled>Choose an audience</option>
            {creator.privacyOptions.map((o) => (
              <option key={o} value={o} disabled={branded && o === 'SELF_ONLY'}>
                {PRIVACY[o] ?? o}{branded && o === 'SELF_ONLY' ? ' (not available for branded content)' : ''}
              </option>
            ))}
          </select>
          {branded && privacy === 'SELF_ONLY' && <ErrorText>Branded content visibility cannot be set to private.</ErrorText>}
        </label>

        <fieldset>
          <legend className="font-semibold mb-2">Allow users to</legend>
          <div className="flex flex-wrap gap-6">
            <Check label="Comment" checked={allowComment} disabled={creator.commentDisabled} onChange={setAllowComment} />
            <Check label="Duet" checked={allowDuet} disabled={creator.duetDisabled} onChange={setAllowDuet} />
            <Check label="Stitch" checked={allowStitch} disabled={creator.stitchDisabled} onChange={setAllowStitch} />
          </div>
        </fieldset>

        <fieldset className="border border-outline-variant/50 p-4">
          <Check label={<b>Disclose video content</b>} checked={disclose} onChange={(v) => { setDisclose(v); if (!v) { setYourBrand(false); setBranded(false) } }} />
          <p className="text-sm text-on-surface-variant mt-2">Turn on to disclose that this video promotes goods or services in exchange for something of value. Your video could promote yourself, a third party, or both.</p>
          {disclose && (
            <div className="mt-4 grid gap-3">
              <Check label="Your brand: you are promoting yourself or your own business" checked={yourBrand} onChange={setYourBrand} />
              <Check label="Branded content: you are promoting another brand or a third party" checked={branded} onChange={setBranded} />
              {(yourBrand || branded) && <p className="text-sm">Your video will be labeled as "{branded ? 'Paid partnership' : 'Promotional content'}". This cannot be changed once your video is posted.</p>}
              {discloseIncomplete && <p className="text-sm text-error">You need to indicate if your content promotes yourself, a third party, or both.</p>}
            </div>
          )}
        </fieldset>

        <p className="text-sm text-on-surface-variant">
          By posting, you agree to TikTok's {branded && <>{policy('https://www.tiktok.com/legal/page/global/bc-policy/en', 'Branded Content Policy')} and </>}
          {policy('https://www.tiktok.com/legal/page/global/music-usage-confirmation/en', 'Music Usage Confirmation')}.
        </p>
        </>}

        <div>
          <button
            disabled={!canPost}
            className={btn}
            onClick={async () => {
              if (!file) return
              setBusy(true)
              setError('')
              const fd = new FormData()
              fd.set('video', file)
              fd.set('accountId', accountId)
              if (draft) fd.set('draft', 'yes')
              fd.set('caption', caption)
              fd.set('privacy', privacy)
              fd.set('duration', String(duration))
              for (const [k, v] of Object.entries({ allowComment, allowDuet, allowStitch, yourBrand, brandedContent: branded })) if (v) fd.set(k, 'yes')
              try {
                const r = await publishVideo({ data: fd })
                if (r.ok) {
                  await onPosted()
                  setPostId(r.value)
                } else setError(r.error)
              } catch {
                setError('The upload was interrupted. Check your connection and the list below before trying again.')
              }
              setBusy(false)
            }}
          >
            {busy ? 'Sending to TikTok…' : draft ? 'Send draft to TikTok' : 'Post to TikTok'}
          </button>
          <ErrorText>{error}</ErrorText>
        </div>
      </div>
    </div>
  )
}
