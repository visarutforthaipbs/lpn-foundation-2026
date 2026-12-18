import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { routing } from './i18n/routing'
import { legacyPostDestination } from './lib/legacy-posts'
import { isDraftLocale } from './i18n/locales'

// Next.js 16 renamed the `middleware` file convention to `proxy`.
const localeMiddleware = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  const match = path.match(/^\/(?:([a-z]{2})\/)?post\/(.+)$/)
  if (match) {
    const prefix = match[1] ?? 'en'
    const draft = isDraftLocale(prefix)
    const locale = prefix === 'th' ? 'th' : 'en'
    let oldSlug = match[2]
    try {
      oldSlug = decodeURIComponent(oldSlug)
    } catch {
      // Leave malformed paths for the normal route to handle.
    }
    // my/km/lo readers see posts in their original language: resolve the old slug in either.
    // A Wix post lives in ONE language; an old link may carry the other prefix (/th/post/<en-slug>),
    // so fall back to the other language's slug map rather than 404.
    const other = locale === 'th' ? 'en' : 'th'
    const destination = draft
      ? (legacyPostDestination(oldSlug, 'th') ?? legacyPostDestination(oldSlug, 'en'))?.replace(/^\/(th|en)\//, `/${prefix}/`)
      : (legacyPostDestination(oldSlug, locale) ?? legacyPostDestination(oldSlug, other))
    if (destination) return NextResponse.redirect(new URL(destination, request.url), 308)
  }
  // Wix served English at unprefixed paths (/ghost-fleet, /post/x). Those are permanent moves to /en/…,
  // not the locale middleware's temporary 307. The bare root keeps language detection.
  const first = path.split('/')[1] ?? ''
  if (path !== '/' && !(routing.locales as readonly string[]).includes(first)) {
    const url = request.nextUrl.clone()
    url.pathname = `/en${path}`
    return NextResponse.redirect(url, 308)
  }
  return localeMiddleware(request)
}

// Run locale routing only on frontend paths. Exclude Payload's admin & API
// (/admin, /api), Next internals (_next), Payload internals (_payload), and any
// path containing a dot (static files, favicon, etc.).
export const config = {
  matcher: ['/((?!api|admin|_next|_payload|.*\\..*).*)'],
}
