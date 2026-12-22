// Server-only core of the public tools (METANETSOFT Social, METANETSOFT Insights):
// customer accounts, encrypted TikTok tokens and TikTok API calls. Storage is SQLite on a persistent volume.
// Env: TOOLS_SECRET, TOOLS_DB, TIKTOK_{SOCIAL,INSIGHTS}_CLIENT_{KEY,SECRET}; optional TIKTOK_*_SANDBOX_CLIENT_*
// used only for the addresses in TOOLS_SANDBOX_EMAILS.
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import nodemailer from 'nodemailer'

export type AppId = 'social' | 'insights'
export const SCOPES: Record<AppId, string[]> = {
  social: ['user.info.basic', 'video.publish', 'video.upload'],
  insights: ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list'],
}
const API = 'https://open.tiktokapis.com'
const MIN = 60_000
const DAY = 24 * 60 * MIN
export const SESSION_DAYS = 14
export const MAX_VIDEO_BYTES = 64 * 1024 * 1024 // TikTok's limit for a single-chunk upload

/** An error whose message is written for the person using the tool. */
export class UserError extends Error {}

function env(name: string): string {
  const v = (process.env[name] ?? '').trim()
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[0] === v[v.length - 1]) return v.slice(1, -1).trim()
  return v
}
export const redirectUri = () => env('TIKTOK_REDIRECT_URI') || 'https://metanetsoft.com/tiktok/callback'

// --- storage ---
let handle: DatabaseSync | undefined
function db(): DatabaseSync {
  if (handle) return handle
  const path = env('TOOLS_DB') || '/app/data/tools.db'
  mkdirSync(dirname(path), { recursive: true })
  const d = new DatabaseSync(path)
  d.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS codes (id TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL, code TEXT NOT NULL, pass TEXT, attempts INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth (state TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, app TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, app TEXT NOT NULL, sandbox INTEGER NOT NULL,
      open_id TEXT NOT NULL, name TEXT NOT NULL, avatar TEXT NOT NULL, scope TEXT NOT NULL, tokens TEXT NOT NULL, created INTEGER NOT NULL,
      UNIQUE (user_id, app, open_id));
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, publish_id TEXT NOT NULL,
      caption TEXT NOT NULL, privacy TEXT NOT NULL, status TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
  `)
  handle = d
  return d
}
const id = () => randomBytes(16).toString('hex')
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

function secret(): string {
  const s = env('TOOLS_SECRET')
  if (s.length < 32) throw new Error('TOOLS_SECRET_MISSING')
  return s
}
const aesKey = () => Buffer.from(hkdfSync('sha256', secret(), 'metanetsoft-tools', 'tiktok-tokens', 32))
export function seal(plain: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', aesKey(), iv)
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64')
}
export function unseal(sealed: string): string {
  const b = Buffer.from(sealed, 'base64')
  const d = createDecipheriv('aes-256-gcm', aesKey(), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
}

// --- rate limits (single instance, so memory is enough) ---
const hits = new Map<string, number[]>()
export function limit(key: string, max: number, windowMs: number) {
  const now = Date.now()
  if (hits.size > 10_000) for (const [k, v] of hits) if (v[v.length - 1] < now - DAY) hits.delete(k)
  const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs)
  if (recent.length >= max) throw new UserError('Too many attempts. Please wait a while and try again.')
  recent.push(now)
  hits.set(key, recent)
}

// --- passwords, codes, sessions ---
const kdf = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))))
async function hashPassword(pw: string): Promise<string> {
  if (pw.length < 10 || pw.length > 200) throw new UserError('Use a password of at least 10 characters.')
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await kdf(pw, salt)).toString('hex')}`
}
async function passwordMatches(pw: string, stored: string | undefined): Promise<boolean> {
  const [salt, key] = (stored ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`).split(':')
  const got = await kdf(pw.slice(0, 200), Buffer.from(salt, 'hex')) // always runs, so timing does not reveal unknown emails
  return timingSafeEqual(got, Buffer.from(key, 'hex')) && stored !== undefined
}
function cleanEmail(raw: string): string {
  const e = raw.trim().toLowerCase()
  if (e.length > 254 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(e)) throw new UserError('Enter a valid email address.')
  return e
}

async function mail(to: string, subject: string, text: string) {
  if (!env('MAIL_HOST')) throw new Error('MAIL_CONFIG_MISSING')
  const port = Number.parseInt(env('MAIL_PORT'), 10)
  const encryption = (env('MAIL_ENCRYPTION') || 'tls').toLowerCase()
  await nodemailer
    .createTransport({
      host: env('MAIL_HOST'),
      port,
      secure: encryption === 'ssl' || port === 465,
      auth: { user: env('MAIL_USERNAME'), pass: env('MAIL_PASSWORD') },
      requireTLS: encryption === 'tls',
      tls: { rejectUnauthorized: (env('MAIL_TLS_REJECT_UNAUTHORIZED') || 'true').toLowerCase() !== 'false' },
    })
    .sendMail({ from: `METANETSOFT <${env('MAIL_FROM_ADDRESS')}>`, to, subject, text })
}

const codeHash = (codeId: string, code: string) => createHmac('sha256', secret()).update(`${codeId}:${code}`).digest('hex')
const SIGN = '\n\nMETANETSOFT LTD\nhttps://metanetsoft.com'

/** Starts a sign-up or password reset. The returned id stays in the browser that asked, so a code only works there. */
export async function requestCode(kind: 'signup' | 'reset', rawEmail: string, password: string, ip: string): Promise<string> {
  const email = cleanEmail(rawEmail)
  limit(`code-ip:${ip}`, 10, 60 * MIN)
  limit(`code-mail:${email}`, 4, 60 * MIN)
  limit('code-all', 200, 60 * MIN)
  const pass = await hashPassword(password)
  const exists = db().prepare('SELECT 1 FROM users WHERE email = ?').get(email)
  const codeId = id()
  // The caller gets the same answer whether or not the address is registered.
  if (kind === 'signup' && exists) {
    await mail(email, 'You already have a METANETSOFT account', `Someone tried to create an account with this address, but it already has one. Sign in at https://metanetsoft.com/account/login or reset your password there.\n\nIf this was not you, you can ignore this email.${SIGN}`)
    return codeId
  }
  if (kind === 'reset' && !exists) return codeId
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  db().prepare('DELETE FROM codes WHERE expires < ?').run(Date.now())
  db().prepare('INSERT INTO codes (id, email, kind, code, pass, expires) VALUES (?, ?, ?, ?, ?, ?)').run(codeId, email, kind, codeHash(codeId, code), pass, Date.now() + 15 * MIN)
  await mail(email, `${code} is your METANETSOFT code`, `Your ${kind === 'signup' ? 'verification' : 'password reset'} code is ${code}. It is valid for 15 minutes.\n\nIf you did not ask for it, you can ignore this email.${SIGN}`)
  return codeId
}

export function confirmCode(codeId: string, code: string): string {
  const row = db().prepare('SELECT * FROM codes WHERE id = ? AND expires > ?').get(codeId, Date.now()) as Record<string, any> | undefined
  const wrong = new UserError('That code is not correct or has expired.')
  if (!row || row.attempts >= 5) throw wrong
  db().prepare('UPDATE codes SET attempts = attempts + 1 WHERE id = ?').run(codeId)
  if (!timingSafeEqual(Buffer.from(row.code), Buffer.from(codeHash(codeId, code.replace(/\s/g, ''))))) throw wrong
  db().prepare('DELETE FROM codes WHERE email = ?').run(row.email)
  const user = db().prepare('SELECT id FROM users WHERE email = ?').get(row.email) as { id: string } | undefined
  if (row.kind === 'reset') {
    if (!user) throw wrong
    db().prepare('UPDATE users SET pass = ? WHERE id = ?').run(row.pass, user.id)
    db().prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
    return newSession(user.id)
  }
  if (user) throw wrong
  const userId = id()
  db().prepare('INSERT INTO users (id, email, pass, created) VALUES (?, ?, ?, ?)').run(userId, row.email, row.pass, Date.now())
  return newSession(userId)
}

function newSession(userId: string): string {
  const token = randomBytes(32).toString('hex')
  db().prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now())
  db().prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').run(sha(token), userId, Date.now() + SESSION_DAYS * DAY)
  return token
}
export async function login(rawEmail: string, password: string, ip: string): Promise<string> {
  const email = cleanEmail(rawEmail)
  limit(`login-ip:${ip}`, 30, 15 * MIN)
  limit(`login:${email}:${ip}`, 8, 15 * MIN)
  const u = db().prepare('SELECT id, pass FROM users WHERE email = ?').get(email) as { id: string; pass: string } | undefined
  if (!(await passwordMatches(password, u?.pass)) || !u) throw new UserError('Email or password is not correct.')
  return newSession(u.id)
}
export function logout(token: string) {
  db().prepare('DELETE FROM sessions WHERE hash = ?').run(sha(token))
}
export interface User {
  id: string
  email: string
}
export function userFor(token: string | undefined): User | null {
  if (!token) return null
  const u = db()
    .prepare('SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?')
    .get(sha(token), Date.now()) as unknown as User | undefined
  return u ? { id: u.id, email: u.email } : null
}
export async function deleteUser(user: User, password: string) {
  limit(`delete:${user.id}`, 8, 15 * MIN)
  const row = db().prepare('SELECT pass FROM users WHERE id = ?').get(user.id) as { pass: string } | undefined
  if (!(await passwordMatches(password, row?.pass))) throw new UserError('Password is not correct.')
  const all = db().prepare('SELECT * FROM accounts WHERE user_id = ?').all(user.id) as unknown as AccountRow[]
  await Promise.all(all.map(revoke))
  db().prepare('DELETE FROM users WHERE id = ?').run(user.id)
}

// --- TikTok Login Kit ---
interface Tokens {
  access: string
  refresh: string
  expires: number
  refreshExpires: number
}
interface AccountRow {
  id: string
  user_id: string
  app: AppId
  sandbox: number
  open_id: string
  name: string
  avatar: string
  scope: string
  tokens: string
}
const usesSandbox = (u: User) => env('TOOLS_SANDBOX_EMAILS').toLowerCase().split(',').map((x) => x.trim()).includes(u.email)
function keys(app: AppId, sandbox: boolean) {
  const p = `TIKTOK_${app.toUpperCase()}_${sandbox ? 'SANDBOX_' : ''}CLIENT_`
  const k = { client_key: env(`${p}KEY`), client_secret: env(`${p}SECRET`) }
  if (!k.client_key || !k.client_secret) throw new UserError('TikTok connection is not available right now. Please try again later.')
  return k
}

export function authorizeUrl(user: User, app: AppId): string {
  const { client_key } = keys(app, usesSandbox(user))
  const state = randomBytes(24).toString('hex')
  db().prepare('DELETE FROM oauth WHERE expires < ?').run(Date.now())
  db().prepare('INSERT INTO oauth (state, user_id, app, expires) VALUES (?, ?, ?, ?)').run(sha(state), user.id, app, Date.now() + 15 * MIN)
  const q = new URLSearchParams({ client_key, scope: SCOPES[app].join(','), response_type: 'code', redirect_uri: redirectUri(), state, disable_auto_auth: '1' })
  return `https://www.tiktok.com/v2/auth/authorize/?${q}`
}

async function tokenCall(app: AppId, sandbox: boolean, params: Record<string, string>) {
  const r = await fetch(`${API}/v2/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...keys(app, sandbox), ...params }),
    signal: AbortSignal.timeout(20_000),
  })
  const j = (await r.json()) as Record<string, any>
  if (!j.access_token) {
    console.error('[tiktok] token request failed', app, j.error, j.log_id)
    throw new UserError('TikTok did not confirm the connection. Please connect the account again.')
  }
  const now = Date.now()
  const tokens: Tokens = { access: j.access_token, refresh: j.refresh_token, expires: now + Number(j.expires_in) * 1000, refreshExpires: now + Number(j.refresh_expires_in) * 1000 }
  return { tokens, openId: String(j.open_id), scope: String(j.scope) }
}

/** Finishes the OAuth redirect and returns the app it belongs to. The state must have been issued to this same user. */
export async function finishConnect(user: User, state: string, code: string | undefined, error: string | undefined): Promise<AppId> {
  const row = db().prepare('DELETE FROM oauth WHERE state = ? AND user_id = ? AND expires > ? RETURNING app').get(sha(state), user.id, Date.now()) as { app: AppId } | undefined
  if (!row) throw new UserError('This sign-in link has expired. Please connect the account again.')
  if (error === 'access_denied') throw new UserError('You cancelled the TikTok authorization, so nothing was connected.')
  if (!code) throw new UserError('TikTok did not complete the authorization. Please try again.')
  const sandbox = usesSandbox(user)
  const { tokens, openId, scope } = await tokenCall(row.app, sandbox, { grant_type: 'authorization_code', code, redirect_uri: redirectUri() })
  const info = await request(tokens.access, '/v2/user/info/?fields=open_id,avatar_url,display_name', undefined, 'GET')
  db()
    .prepare(
      `INSERT INTO accounts (id, user_id, app, sandbox, open_id, name, avatar, scope, tokens, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, app, open_id) DO UPDATE SET sandbox = excluded.sandbox, name = excluded.name, avatar = excluded.avatar, scope = excluded.scope, tokens = excluded.tokens`,
    )
    .run(id(), user.id, row.app, sandbox ? 1 : 0, openId, String(info.user.display_name ?? ''), String(info.user.avatar_url ?? ''), scope, seal(JSON.stringify(tokens)), Date.now())
  return row.app
}

export function listAccounts(user: User, app: AppId) {
  const rows = db().prepare('SELECT id, name, avatar, scope FROM accounts WHERE user_id = ? AND app = ? ORDER BY created').all(user.id, app) as unknown as AccountRow[]
  return rows.map((a) => ({ id: a.id, name: a.name, avatar: a.avatar, missing: SCOPES[app].filter((s) => !a.scope.split(',').includes(s)) }))
}
function own(user: User, accountId: string, app?: AppId): AccountRow {
  const a = db().prepare('SELECT * FROM accounts WHERE id = ? AND user_id = ?').get(accountId, user.id) as unknown as AccountRow | undefined
  if (!a || (app && a.app !== app)) throw new UserError('That TikTok account is not connected.')
  return a
}
async function revoke(a: AccountRow) {
  try {
    const t = JSON.parse(unseal(a.tokens)) as Tokens
    await fetch(`${API}/v2/oauth/revoke/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...keys(a.app, !!a.sandbox), token: t.access }),
      signal: AbortSignal.timeout(10_000),
    })
  } catch (e) {
    console.error('[tiktok] revoke failed', (e as Error).message)
  }
}
export async function disconnect(user: User, accountId: string) {
  const a = own(user, accountId)
  await revoke(a)
  db().prepare('DELETE FROM accounts WHERE id = ?').run(a.id)
}

const refreshing = new Map<string, Promise<string>>()
async function accessToken(a: AccountRow): Promise<string> {
  const t = JSON.parse(unseal(a.tokens)) as Tokens
  if (Date.now() < t.expires - MIN) return t.access
  if (Date.now() > t.refreshExpires) throw new UserError('The TikTok connection has expired. Please connect the account again.')
  // TikTok rotates refresh tokens, so parallel requests must share one refresh.
  let p = refreshing.get(a.id)
  if (!p) {
    p = tokenCall(a.app, !!a.sandbox, { grant_type: 'refresh_token', refresh_token: t.refresh })
      .then((r) => {
        db().prepare('UPDATE accounts SET tokens = ?, scope = ? WHERE id = ?').run(seal(JSON.stringify(r.tokens)), r.scope, a.id)
        return r.tokens.access
      })
      .finally(() => refreshing.delete(a.id))
    refreshing.set(a.id, p)
  }
  return p
}

const MESSAGES: Record<string, string> = {
  access_token_invalid: 'The TikTok connection is no longer valid. Please connect the account again.',
  scope_not_authorized: 'A permission this tool needs was not granted. Please connect the account again and allow it.',
  scope_permission_missed: 'A permission this tool needs was not granted. Please connect the account again and allow it.',
  rate_limit_exceeded: 'TikTok is receiving too many requests. Please try again in a minute.',
  spam_risk_too_many_posts: 'This account has reached the daily number of posts TikTok allows. Please try again tomorrow.',
  spam_risk_user_banned_from_posting: 'TikTok does not currently allow this account to post.',
  too_many_pending_share: 'This account already has the maximum number of drafts waiting in TikTok. Finish or delete some of them first.',
  spam_risk_too_many_pending_share: 'This account has too many posts waiting on TikTok. Please try again later.',
  reached_active_user_cap: 'TikTok has reached its daily limit for new posts from this tool. Please try again tomorrow.',
  unaudited_client_can_only_post_to_private_accounts: 'TikTok only accepts posts from this tool to private accounts at the moment.',
  privacy_level_option_mismatch: 'That audience is not available for this account. Please choose another one.',
}
async function request(token: string, path: string, body?: unknown, method = 'POST') {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  const j = (await r.json()) as { data?: any; error?: { code: string; message: string; log_id?: string } }
  if (j.error && j.error.code !== 'ok') {
    console.error('[tiktok]', path.split('?')[0], j.error.code, j.error.log_id)
    throw new UserError(MESSAGES[j.error.code] ?? `TikTok could not complete the request (${j.error.code}).`)
  }
  return j.data
}

// --- METANETSOFT Social: Content Posting API (Direct Post) ---
export async function creator(user: User, accountId: string) {
  const a = own(user, accountId, 'social')
  const c = await request(await accessToken(a), '/v2/post/publish/creator_info/query/', {})
  return {
    username: String(c.creator_username ?? ''),
    nickname: String(c.creator_nickname ?? a.name),
    avatar: String(c.creator_avatar_url ?? a.avatar),
    privacyOptions: c.privacy_level_options as string[],
    commentDisabled: !!c.comment_disabled,
    duetDisabled: !!c.duet_disabled,
    stitchDisabled: !!c.stitch_disabled,
    maxDurationSec: Number(c.max_video_post_duration_sec),
  }
}
export interface PostInput {
  accountId: string
  /** Send to the creator's TikTok inbox to finish there, instead of posting directly. */
  draft: boolean
  caption: string
  privacy: string
  allowComment: boolean
  allowDuet: boolean
  allowStitch: boolean
  yourBrand: boolean
  brandedContent: boolean
  durationSec: number
  video: Buffer
}
export async function publish(user: User, p: PostInput): Promise<string> {
  const a = own(user, p.accountId, 'social')
  limit(`post:${user.id}`, 20, 60 * MIN)
  if (p.video.length === 0 || p.video.length > MAX_VIDEO_BYTES) throw new UserError('Choose a video of up to 64 MB.')
  if (p.video.subarray(4, 8).toString('latin1') !== 'ftyp') throw new UserError('Choose an MP4 or MOV video.')
  if (p.caption.length > 2200) throw new UserError('The caption can have up to 2,200 characters.')
  const size = p.video.length
  const source_info = { source: 'FILE_UPLOAD', video_size: size, chunk_size: size, total_chunk_count: 1 }
  if (p.draft) return send(a, p, '/v2/post/publish/inbox/video/init/', { source_info })
  const c = await creator(user, p.accountId) // fresh settings, as TikTok requires before every post
  if (!c.privacyOptions.includes(p.privacy)) throw new UserError('Choose who can view this video.')
  if (p.brandedContent && p.privacy === 'SELF_ONLY') throw new UserError('Branded content visibility cannot be set to private.')
  if (p.durationSec > c.maxDurationSec) throw new UserError(`This account can post videos of up to ${c.maxDurationSec} seconds.`)
  return send(a, p, '/v2/post/publish/video/init/', {
    post_info: {
      title: p.caption,
      privacy_level: p.privacy,
      disable_comment: c.commentDisabled || !p.allowComment,
      disable_duet: c.duetDisabled || !p.allowDuet,
      disable_stitch: c.stitchDisabled || !p.allowStitch,
      brand_organic_toggle: p.yourBrand,
      brand_content_toggle: p.brandedContent,
    },
    source_info,
  })
}
async function send(a: AccountRow, p: PostInput, path: string, body: unknown): Promise<string> {
  const size = p.video.length
  const data = await request(await accessToken(own({ id: a.user_id, email: '' }, a.id)), path, body)
  const up = await fetch(data.upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': p.video.subarray(8, 10).toString('latin1') === 'qt' ? 'video/quicktime' : 'video/mp4', 'Content-Length': String(size), 'Content-Range': `bytes 0-${size - 1}/${size}` },
    body: new Uint8Array(p.video),
    signal: AbortSignal.timeout(5 * MIN),
  })
  if (!up.ok) throw new UserError('The video could not be sent to TikTok. Please try again.')
  const postId = id()
  db().prepare('INSERT INTO posts (id, account_id, publish_id, caption, privacy, status, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(postId, a.id, data.publish_id, p.draft ? '' : p.caption, p.draft ? 'DRAFT' : p.privacy, 'PROCESSING_UPLOAD', Date.now())
  return postId
}
export async function postStatus(user: User, postId: string) {
  const row = db().prepare('SELECT p.publish_id, p.account_id FROM posts p JOIN accounts a ON a.id = p.account_id WHERE p.id = ? AND a.user_id = ?').get(postId, user.id) as { publish_id: string; account_id: string } | undefined
  if (!row) throw new UserError('That post was not found.')
  const d = await request(await accessToken(own(user, row.account_id)), '/v2/post/publish/status/fetch/', { publish_id: row.publish_id })
  const status = String(d.status)
  const reason = String(d.fail_reason ?? '')
  db().prepare('UPDATE posts SET status = ?, reason = ? WHERE id = ?').run(status, reason, postId)
  return { status, reason }
}
export function listPosts(user: User, accountId: string) {
  const a = own(user, accountId, 'social')
  const rows = db().prepare('SELECT id, caption, privacy, status, reason, created FROM posts WHERE account_id = ? ORDER BY created DESC LIMIT 20').all(a.id) as Record<string, any>[]
  return rows.map((r) => ({ id: String(r.id), caption: String(r.caption), privacy: String(r.privacy), status: String(r.status), reason: String(r.reason), created: Number(r.created) }))
}

// --- METANETSOFT Insights: Display API (read only, never stored) ---
export async function profile(user: User, accountId: string) {
  const token = await accessToken(own(user, accountId, 'insights'))
  const { user: u } = await request(token, '/v2/user/info/?fields=open_id,avatar_url,display_name,username,bio_description,profile_deep_link,is_verified,follower_count,following_count,likes_count,video_count', undefined, 'GET')
  return {
    name: String(u.display_name ?? ''),
    username: String(u.username ?? ''),
    avatar: String(u.avatar_url ?? ''),
    bio: String(u.bio_description ?? ''),
    link: String(u.profile_deep_link ?? ''),
    verified: !!u.is_verified,
    followers: Number(u.follower_count ?? 0),
    following: Number(u.following_count ?? 0),
    likes: Number(u.likes_count ?? 0),
    videos: Number(u.video_count ?? 0),
  }
}
export async function videos(user: User, accountId: string, cursor?: number) {
  const token = await accessToken(own(user, accountId, 'insights'))
  const d = await request(token, '/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,share_url,create_time,view_count,like_count,comment_count,share_count', { max_count: 20, ...(cursor ? { cursor } : {}) })
  return {
    cursor: Number(d.cursor ?? 0),
    hasMore: !!d.has_more,
    videos: ((d.videos ?? []) as Record<string, any>[]).map((v) => ({
      id: String(v.id),
      title: String(v.title || v.video_description || ''),
      cover: String(v.cover_image_url ?? ''),
      url: String(v.share_url ?? ''),
      created: Number(v.create_time ?? 0) * 1000,
      duration: Number(v.duration ?? 0),
      views: Number(v.view_count ?? 0),
      likes: Number(v.like_count ?? 0),
      comments: Number(v.comment_count ?? 0),
      shares: Number(v.share_count ?? 0),
    })),
  }
}
