import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Crawl policy (AGENTS.md — SEO/AIEO).
 * - Everything public is crawlable; /admin and the API are not — except uploaded media, which
 *   og:image, Google Images and AI answer cards need to fetch.
 * - AI answer and training crawlers are allowed on purpose: LPN wants its work on trafficking and
 *   migrant-worker rights cited in AI answers. Changing this is an owner decision — to opt out of
 *   model training only, give GPTBot, Google-Extended, Applebot-Extended, CCBot and ClaudeBot
 *   `disallow: '/'` and keep the search agents (OAI-SearchBot, ChatGPT-User, PerplexityBot,
 *   Perplexity-User, Claude-SearchBot, Claude-User).
 * - Draft locales (my/km/lo) stay crawlable so bots can read their `noindex`.
 */
const PRIVATE = ['/admin', '/api/']
const PUBLIC_MEDIA = '/api/media/file/'

const AI_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: ['/', PUBLIC_MEDIA], disallow: PRIVATE },
      { userAgent: AI_AGENTS, allow: ['/', PUBLIC_MEDIA], disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
