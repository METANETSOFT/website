import { useState, type FormEvent } from 'react'
import { confirmCode, login, requestCode } from '../lib/tools-fns'
import { Check, ErrorText, Field, Page, btn } from './tools-ui'

export const safeNext = (s: Record<string, unknown>) => ({ next: s.next === '/insights/app' ? '/insights/app' : '/social/app' })

export function AuthForm({ start, next }: { start: 'login' | 'signup'; next: string }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>(start)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [codeId, setCodeId] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const link = 'underline text-on-surface cursor-pointer'
  const q = `?next=${encodeURIComponent(next)}`

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (codeId || mode === 'login') {
        const r = codeId ? await confirmCode({ data: { id: codeId, code } }) : await login({ data: { email, password } })
        if (r.ok) return void (window.location.href = next)
        setError(r.error)
      } else {
        const r = await requestCode({ data: { kind: mode, email, password } })
        if (r.ok) setCodeId(r.value)
        else setError(r.error)
      }
    } catch {
      setError('We could not reach the server. Please try again.')
    }
    setBusy(false)
  }

  if (codeId)
    return (
      <Page>
        <h1 className="text-3xl font-headline font-bold mb-3">Check your email</h1>
        <p className="text-on-surface-variant mb-6">We sent a message to {email}. Enter the 6-digit code from it within 15 minutes.</p>
        <form onSubmit={submit}>
          <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value)} />
          <ErrorText>{error}</ErrorText>
          <button disabled={busy} className={btn}>Confirm</button>
        </form>
        <p className="mt-6 text-on-surface-variant">Nothing arrived? Check spam, or <button className={link} onClick={() => { setCodeId(''); setCode(''); setError('') }}>go back and try again</button>.</p>
      </Page>
    )

  return (
    <Page>
      <h1 className="text-3xl font-headline font-bold mb-3">{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Sign in'}</h1>
      <p className="text-on-surface-variant mb-6">One METANETSOFT account works for both Social and Insights.</p>
      <form onSubmit={submit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={mode === 'reset' ? 'New password' : 'Password'} name="password" type="password" required minLength={mode === 'login' ? undefined : 10} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} hint={mode === 'login' ? undefined : 'At least 10 characters'} value={password} onChange={(e) => setPassword(e.target.value)} />
        {mode === 'signup' && (
          <div className="mb-5">
            <Check checked={agreed} onChange={setAgreed} label={<>I agree to the <a className={link} href="/terms" target="_blank">Terms of Service</a> and have read the <a className={link} href="/privacy" target="_blank">Privacy Policy</a>.</>} />
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        <button disabled={busy || (mode === 'signup' && !agreed)} className={btn}>{mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send code' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-on-surface-variant">
        {mode === 'login' ? (
          <>New here? <a className={link} href={`/account/signup${q}`}>Create an account</a>. <button className={link} onClick={() => { setMode('reset'); setError(''); setPassword('') }}>Forgot your password?</button></>
        ) : (
          <>Already registered? <a className={link} href={`/account/login${q}`}>Sign in</a>.</>
        )}
      </p>
    </Page>
  )
}
