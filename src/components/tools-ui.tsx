import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useRouter } from '@tanstack/react-router'
import { Nav, Footer } from './site'
import { connect, disconnect, logout } from '../lib/tools-fns'
import type { AppId } from '../server/tools'

export const card = 'border border-outline-variant/40 bg-surface-container-low p-6'
const base = 'inline-flex items-center justify-center gap-2 px-5 py-3 font-headline font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer'
export const btn = `${base} bg-tertiary text-black hover:bg-tertiary-dim`
export const btnQuiet = `${base} border border-outline-variant text-on-surface hover:border-tertiary`
export const field = 'w-full bg-surface-container-high px-4 py-3 border border-outline-variant text-on-surface focus:outline-2 focus:outline-tertiary'

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 pt-36 md:pt-32 pb-24 px-6 md:px-12">
        <div className={`${wide ? 'max-w-6xl' : 'max-w-md'} mx-auto`}>{children}</div>
      </main>
      <Footer />
    </div>
  )
}

export function Field({ label, hint, ...p }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block mb-4">
      <span className="block font-semibold mb-2">{label}</span>
      <input {...p} className={field} />
      {hint && <span className="block text-sm text-on-surface-variant mt-1">{hint}</span>}
    </label>
  )
}
export const ErrorText = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="text-error my-3">{children}</p> : null)

export function Check({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={'flex items-start gap-3 ' + (disabled ? 'opacity-40' : 'cursor-pointer')}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0 accent-tertiary" />
      <span>{label}</span>
    </label>
  )
}

export function AppHeader({ app, email }: { app: AppId; email: string }) {
  const tab = (id: AppId, label: string) => (
    <a href={`/${id}/app`} aria-current={app === id ? 'page' : undefined} className={`py-3 border-b-2 font-headline font-bold ${app === id ? 'border-tertiary text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}>
      {label}
    </a>
  )
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-outline-variant/40 mb-8">
      <div className="flex gap-6">
        {tab('social', 'METANETSOFT Social')}
        {tab('insights', 'METANETSOFT Insights')}
      </div>
      <div className="flex items-center gap-5 text-sm text-on-surface-variant pb-2">
        <a href="/account" className="hover:text-on-surface">{email}</a>
        <button className="hover:text-on-surface cursor-pointer" onClick={async () => { await logout(); window.location.href = `/${app}` }}>Sign out</button>
      </div>
    </div>
  )
}

export function ConnectButton({ app, label = 'Continue with TikTok', quiet }: { app: AppId; label?: string; quiet?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <div>
      <button
        disabled={busy}
        className={quiet ? btnQuiet : `${base} bg-white text-black hover:bg-primary`}
        onClick={async () => {
          setBusy(true)
          const r = await connect({ data: { app } })
          if (r.ok) window.location.href = r.value
          else {
            setError(r.error)
            setBusy(false)
          }
        }}
      >
        <TikTokMark /> {label}
      </button>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

export interface Connected {
  id: string
  name: string
  avatar: string
  missing: string[]
}
/** Picks which connected account is in use; every account belongs to the signed-in customer. */
export function AccountBar({ app, accounts, selected, onSelect }: { app: AppId; accounts: Connected[]; selected: string; onSelect: (id: string) => void }) {
  const router = useRouter()
  const current = accounts.find((a) => a.id === selected)
  const [error, setError] = useState('')
  return (
    <section aria-label="Connected TikTok accounts" className="mb-8">
      <div className="flex flex-wrap items-center gap-3">
        {accounts.map((a) => (
          <button key={a.id} aria-pressed={a.id === selected} onClick={() => onSelect(a.id)} className={`flex items-center gap-3 px-3 py-2 border cursor-pointer ${a.id === selected ? 'border-tertiary bg-surface-container-high' : 'border-outline-variant/60 text-on-surface-variant'}`}>
            {a.avatar && <img src={a.avatar} alt="" className="w-8 h-8 rounded-full" />}
            {a.name}
          </button>
        ))}
        <ConnectButton app={app} label="Add account" quiet />
        {current && (
          <button
            className="text-sm text-on-surface-variant hover:text-error ml-auto cursor-pointer"
            onClick={async () => {
              if (!window.confirm(`Disconnect ${current.name}? We revoke the TikTok permission and delete the stored connection.`)) return
              const r = await disconnect({ data: { id: current.id } })
              if (r.ok) router.invalidate()
              else setError(r.error)
            }}
          >
            Disconnect {current.name}
          </button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
      {current && current.missing.length > 0 && <ErrorText>A permission was switched off on the TikTok screen, so this tool cannot work fully. Add the account again and allow it.</ErrorText>}
    </section>
  )
}

export function TikTokMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
    </svg>
  )
}
