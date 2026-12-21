import type { MetadataRoute } from 'next'
import { getAllPageSlugs, getAllPostSlugs, getStories } from '@/lib/api'
import { SITE_URL, INDEXED_LOCALES, DEFAULT_LOCALE } from '@/lib/seo'

// Rebuilt at most hourly so new posts reach crawlers without a redeploy.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pageSlugs, posts, englishStories, thaiStories] = await Promise.all([
    getAllPageSlugs(), getAllPostSlugs(), getStories('en'), getStories('th'),
  ])
  const entries: MetadataRoute.Sitemap = []
  const newestPost = posts.reduce<string | undefined>((max, p) => {
    const d = p.updatedAt ?? p.publishedAt ?? undefined
    return d && (!max || d > max) ? d : max
  }, undefined)

  // Shared paths (home, blog, pages) exist in every reviewed locale with hreflang + x-default.
  // Unreviewed machine-draft locales (my/km/lo) stay out until signed off — src/i18n/review.ts.
  const shared = new Set<string>(['', '/blog', '/get-help', '/our-work', '/impact', '/stories', '/donate', '/contact'])
  for (const s of pageSlugs) if (s !== 'home') shared.add(`/${s}`)
  for (const p of shared) {
    const languages: Record<string, string> = Object.fromEntries(INDEXED_LOCALES.map((l) => [l, `${SITE_URL}/${l}${p}`]))
    languages['x-default'] = `${SITE_URL}/${DEFAULT_LOCALE}${p}`
    const isListing = p === '' || p === '/blog'
    for (const locale of INDEXED_LOCALES) {
      entries.push({
        url: `${SITE_URL}/${locale}${p}`,
        changeFrequency: isListing ? 'daily' : 'monthly',
        priority: p === '' ? 1 : p === '/get-help' ? 0.9 : 0.7,
        ...(isListing && newestPost ? { lastModified: newestPost } : {}),
        alternates: { languages },
      })
    }
  }

  // Posts live under their own language only (no alternates).
  for (const { slug, language, updatedAt, publishedAt } of posts) {
    entries.push({
      url: `${SITE_URL}/${language}/post/${encodeURIComponent(slug)}`,
      lastModified: updatedAt ?? publishedAt ?? undefined,
      changeFrequency: 'yearly',
      priority: 0.6,
    })
  }
  const storyLocales = new Map<string, string[]>()
  for (const story of englishStories) storyLocales.set(story.slug, ['en'])
  for (const story of thaiStories) storyLocales.set(story.slug, [...(storyLocales.get(story.slug) ?? []), 'th'])
  for (const [slug, locales] of storyLocales) {
    const languages = Object.fromEntries(locales.map((locale) => [locale, `${SITE_URL}/${locale}/stories/${encodeURIComponent(slug)}`]))
    for (const locale of locales) entries.push({ url: `${SITE_URL}/${locale}/stories/${encodeURIComponent(slug)}`, changeFrequency: 'monthly', alternates: { languages } })
  }
  return entries
}
