import { createServerFn } from '@tanstack/react-start'
import { getCookie, getRequestHeader, setResponseHeader } from '@tanstack/react-start/server'
import { LOCALE_COOKIE, pickLocale } from './detect'
import type { LocaleCode } from './types'

// Visitor preference: cookie (explicit switch) → Accept-Language → 'en'.
export const detectLocale = createServerFn({ method: 'GET' }).handler((): LocaleCode => {
  setResponseHeader('Vary', 'Accept-Language, Cookie')
  return pickLocale(getCookie(LOCALE_COOKIE) ?? null, getRequestHeader('accept-language') ?? null)
})
