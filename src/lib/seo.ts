import type { Metadata } from 'next'
import { routing, type Locale } from '@/i18n/routing'
import { LOCALE_META } from '@/i18n/locales'
import { isReviewed } from '@/i18n/review'

function resolveSiteUrl(): URL {
  const candidates = [
    process.env.NEXT_PUBLIC_SERVER_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    process.env.NODE_ENV === 'production' ? 'https://lpn-foundation-2026.vercel.app' : 'http://localhost:3000',
  ]
  for (const candidate of candidates) {
    if (!candidate) continue
    try {
      const url = new URL(candidate)
      if (url.protocol === 'https:' || url.hostname === 'localhost') return url
    } catch { /* Ignore invalid deployment placeholders. */ }
  }
  return new URL('http://localhost:3000')
}

export const SITE_URL_OBJ = resolveSiteUrl()
export const SITE_URL = SITE_URL_OBJ.origin

/** Locales a native speaker has signed off — the only ones that get hreflang / sitemap entries. */
export const INDEXED_LOCALES = routing.locales.filter((l) => isReviewed(l))

/** Thai is the organisation's primary language; x-default points there. */
export const DEFAULT_LOCALE: Locale = 'th'

/**
 * Search/answer engines show ~155–160 characters. Clamp long CMS excerpts on a word
 * (or Thai-safe character) boundary instead of letting Google truncate mid-word.
 */
export function clampDescription(text?: string | null, max = 160): string | undefined {
  if (!text) return undefined
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return undefined
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`
}

/** Absolute URL for a site-relative path or pass-through for absolute URLs. */
export function absoluteUrl(pathOrUrl: string): string {
  return /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`
}

/**
 * Builds localized metadata with hreflang alternates.
 * @param path Locale-agnostic path, e.g. "" for home, "/about", "/post/foo".
 * @param locales Locales this exact path exists in. Defaults to every reviewed locale; posts pass
 *                only their own language so hreflang never points at a URL that 404s.
 */
export function buildMetadata({
  locale,
  path,
  title,
  description,
  image,
  imageAlt,
  locales,
  article,
}: {
  locale: Locale
  path: string
  title: string
  description?: string
  image?: string
  imageAlt?: string
  locales?: Locale[]
  article?: { publishedTime?: string; modifiedTime?: string; authors?: string[]; section?: string }
}): Metadata {
  const available = (locales ?? INDEXED_LOCALES).filter((l) => INDEXED_LOCALES.includes(l))
  const languages: Record<string, string> = Object.fromEntries(available.map((l) => [l, `/${l}${path}`]))
  // x-default only when the page really exists in several languages.
  if (available.length > 1) {
    languages['x-default'] = `/${available.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : available[0]}${path}`
  }

  // OG wants POSIX-style locales (th_TH), not route codes (th).
  const ogLocale = LOCALE_META[locale]?.og ?? 'en_US'
  const ogAlternate = available.filter((l) => l !== locale).map((l) => LOCALE_META[l].og)
  const shareImage = image ? absoluteUrl(image) : `${SITE_URL}/images/lpn-share.png`
  const desc = clampDescription(description)
  const images = [
    image
      ? { url: shareImage, ...(imageAlt ? { alt: imageAlt } : {}) }
      : { url: shareImage, width: 1200, height: 630, alt: 'LPN Foundation' },
  ]

  return {
    title,
    description: desc,
    alternates: {
      canonical: `/${locale}${path}`,
      languages,
    },
    openGraph: {
      title,
      description: desc,
      url: `${SITE_URL}/${locale}${path}`,
      siteName: 'LPN Foundation',
      locale: ogLocale,
      alternateLocale: ogAlternate,
      images,
      ...(article
        ? {
            type: 'article' as const,
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: article.authors,
            section: article.section,
          }
        : { type: 'website' as const }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
      images: [shareImage],
    },
  }
}
