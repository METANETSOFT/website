// Server functions behind the public tools. All logic lives in ../server/tools.ts.
import { createServerFn } from '@tanstack/react-start'
import type { AppId, User } from '../server/tools'

const COOKIE = 'mns_session'
type Fail = { ok: false; error: string }
type Tools = typeof import('../server/tools')

async function run<T>(fn: (t: Tools) => Promise<T> | T): Promise<({ ok: true } & { value: T }) | Fail> {
  const t = await import('../server/tools')
  try {
    return { ok: true, value: await fn(t) }
  } catch (e) {
    if (e instanceof t.UserError) return { ok: false, error: e.message }
    console.error('[tools]', e)
    return { ok: false, error: 'Something went wrong on our side. Please try again.' }
  }
}
async function current(t: Tools): Promise<User | null> {
  const { getCookie } = await import('@tanstack/react-start/server')
  return t.userFor(getCookie(COOKIE))
}
async function need(t: Tools): Promise<User> {
  const u = await current(t)
  if (!u) throw new t.UserError('Your session has ended. Please sign in again.')
  return u
}
async function setSession(t: Tools, token: string) {
  const { setCookie } = await import('@tanstack/react-start/server')
  setCookie(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: t.SESSION_DAYS * 86400 })
}
async function ip(): Promise<string> {
  const { getRequestHeader } = await import('@tanstack/react-start/server')
  return getRequestHeader('cf-connecting-ip') || getRequestHeader('x-forwarded-for')?.split(',')[0].trim() || 'local'
}
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const appId = (v: unknown): AppId => (v === 'insights' ? 'insights' : 'social')

export const getMe = createServerFn({ method: 'GET' }).handler(async () => {
  const t = await import('../server/tools')
  const u = await current(t)
  return u ? { email: u.email } : null
})

export const requestCode = createServerFn({ method: 'POST' })
  .validator((d: { kind: 'signup' | 'reset'; email: string; password: string }) => ({ kind: d.kind === 'reset' ? ('reset' as const) : ('signup' as const), email: str(d.email), password: str(d.password) }))
  .handler(({ data }) => run(async (t) => t.requestCode(data.kind, data.email, data.password, await ip())))

export const confirmCode = createServerFn({ method: 'POST' })
  .validator((d: { id: string; code: string }) => ({ id: str(d.id), code: str(d.code) }))
  .handler(({ data }) => run(async (t) => setSession(t, t.confirmCode(data.id, data.code))))

export const login = createServerFn({ method: 'POST' })
  .validator((d: { email: string; password: string }) => ({ email: str(d.email), password: str(d.password) }))
  .handler(({ data }) => run(async (t) => setSession(t, await t.login(data.email, data.password, await ip()))))

export const logout = createServerFn({ method: 'POST' }).handler(() =>
  run(async (t) => {
    const { getCookie, deleteCookie } = await import('@tanstack/react-start/server')
    t.logout(getCookie(COOKIE) ?? '')
    deleteCookie(COOKIE, { path: '/' })
  }),
)
export const deleteUser = createServerFn({ method: 'POST' })
  .validator((d: { password: string }) => ({ password: str(d.password) }))
  .handler(({ data }) => run(async (t) => t.deleteUser(await need(t), data.password)))

export const getAccounts = createServerFn({ method: 'GET' })
  .validator((d: { app: AppId }) => ({ app: appId(d.app) }))
  .handler(async ({ data }) => {
    const t = await import('../server/tools')
    const u = await current(t)
    return u ? { email: u.email, accounts: t.listAccounts(u, data.app) } : null
  })
export const connect = createServerFn({ method: 'POST' })
  .validator((d: { app: AppId }) => ({ app: appId(d.app) }))
  .handler(({ data }) => run(async (t) => t.authorizeUrl(await need(t), data.app)))
export const finishConnect = createServerFn({ method: 'GET' })
  .validator((d: { state?: string; code?: string; error?: string }) => d)
  .handler(({ data }) => run(async (t) => t.finishConnect(await need(t), str(data.state), data.code, data.error)))
export const disconnect = createServerFn({ method: 'POST' })
  .validator((d: { id: string }) => ({ id: str(d.id) }))
  .handler(({ data }) => run(async (t) => t.disconnect(await need(t), data.id)))

export const getCreator = createServerFn({ method: 'POST' })
  .validator((d: { id: string }) => ({ id: str(d.id) }))
  .handler(({ data }) => run(async (t) => t.creator(await need(t), data.id)))
export const getPosts = createServerFn({ method: 'POST' })
  .validator((d: { id: string }) => ({ id: str(d.id) }))
  .handler(({ data }) => run(async (t) => t.listPosts(await need(t), data.id)))
export const getPostStatus = createServerFn({ method: 'POST' })
  .validator((d: { id: string }) => ({ id: str(d.id) }))
  .handler(({ data }) => run(async (t) => t.postStatus(await need(t), data.id)))
export const publishVideo = createServerFn({ method: 'POST' })
  .validator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error('INVALID_FORM')
    return d
  })
  .handler(({ data }) =>
    run(async (t) => {
      const u = await need(t)
      const file = data.get('video')
      if (!(file instanceof File)) throw new t.UserError('Choose a video first.')
      if (file.size > t.MAX_VIDEO_BYTES) throw new t.UserError('Choose a video of up to 64 MB.')
      const yes = (k: string) => data.get(k) === 'yes'
      return t.publish(u, {
        accountId: str(data.get('accountId')),
        draft: yes('draft'),
        caption: str(data.get('caption')),
        privacy: str(data.get('privacy')),
        allowComment: yes('allowComment'),
        allowDuet: yes('allowDuet'),
        allowStitch: yes('allowStitch'),
        yourBrand: yes('yourBrand'),
        brandedContent: yes('brandedContent'),
        durationSec: Number(data.get('duration')) || 0,
        video: Buffer.from(await file.arrayBuffer()),
      })
    }),
  )

export const getProfile = createServerFn({ method: 'POST' })
  .validator((d: { id: string }) => ({ id: str(d.id) }))
  .handler(({ data }) => run(async (t) => t.profile(await need(t), data.id)))
export const getVideos = createServerFn({ method: 'POST' })
  .validator((d: { id: string; cursor?: number }) => ({ id: str(d.id), cursor: Number(d.cursor) || undefined }))
  .handler(({ data }) => run(async (t) => t.videos(await need(t), data.id, data.cursor)))
