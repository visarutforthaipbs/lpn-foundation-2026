import { draftMode } from 'next/headers'
import { notFound, permanentRedirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { dateLocale, isDraftLocale } from '@/i18n/locales'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getPost, getAllPostSlugs } from '@/lib/api'
import { OFFICE, telHref, buildShareUrls } from '@/lib/content'
import { getHelpChannels, OWN_CHANNEL } from '@/lib/help-channels'
import { MediaImage } from '@/components/MediaImage'
import { RichText } from '@/components/RichText'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from '@/lib/jsonld'
import { legacyPostDestination } from '@/lib/legacy-posts'
import { ButtonLink, MarkLink } from '@/components/ui'
import { tx } from '@/i18n/tx'

// True if the rich-text body already contains an uploaded image (Lexical `upload` node, at any depth).
function hasInlineImage(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  const n = node as { type?: string; children?: unknown[]; root?: unknown }
  if (n.type === 'upload') return true
  if (n.root && hasInlineImage(n.root)) return true
  return Array.isArray(n.children) && n.children.some(hasInlineImage)
}

// Plain text of a Lexical body (first ~400 chars) — used when the CMS excerpt is too thin to describe the post.
function lexicalText(node: unknown, acc: string[] = []): string[] {
  if (!node || typeof node !== 'object' || acc.join(' ').length > 400) return acc
  const n = node as { text?: string; children?: unknown[]; root?: unknown; type?: string }
  if (typeof n.text === 'string') acc.push(n.text)
  if (n.root) lexicalText(n.root, acc)
  if (Array.isArray(n.children)) for (const c of n.children) lexicalText(c, acc)
  if (n.type === 'paragraph' || n.type === 'heading') acc.push(' ')
  return acc
}

// Wix-imported stubs end in a dead "Read more"; it says nothing to a search snippet.
const stripReadMore = (s: string) => s.replace(/\s*(Read more|อ่านต่อ)\s*$/i, '').trim()

function postDescription(post: {
  title?: string | null
  meta?: { description?: string | null } | null
  excerpt?: string | null
  content?: unknown
}) {
  const own = stripReadMore(post.meta?.description || post.excerpt || '')
  if (own.length >= 70) return own
  const body = stripReadMore(lexicalText(post.content).join('').replace(/\s+/g, ' ').trim())
  const best = body.length > own.length ? body : own
  // Stub post with no real text: the title is the most honest description we have.
  if (best.length < 40 && post.title) return post.title
  return best || undefined
}

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale; slug: string }>
}) {
  const { locale, slug: raw } = await props.params
  const slug = decodeURIComponent(raw) // non-ASCII (Thai) slugs arrive percent-encoded
  const post = await getPost(slug, locale)
  if (!post) return {}
  const cover = post.coverImage && typeof post.coverImage !== 'number' ? post.coverImage : undefined
  const author = post.author && typeof post.author !== 'number' ? post.author.name : undefined
  const category = post.category && typeof post.category !== 'number' ? post.category.title : undefined
  return buildMetadata({
    locale,
    path: `/post/${slug}`,
    title: post.meta?.title || post.title,
    description: postDescription(post),
    image: cover?.url ?? undefined,
    imageAlt: cover?.alt || post.title,
    // A post exists in exactly one language — hreflang must not advertise a sibling that 404s.
    locales: [post.language ?? 'en'],
    article: {
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      authors: author ? [author] : undefined,
      section: category,
    },
  })
}

export async function generateStaticParams() {
  // Each post is prerendered only under its own language's locale.
  const posts = await getAllPostSlugs()
  return posts.map(({ slug, language }) => ({ locale: language, slug }))
}

export default async function PostPage(props: {
  params: Promise<{ locale: Locale; slug: string }>
}) {
  const { locale, slug: raw } = await props.params
  const slug = decodeURIComponent(raw)
  setRequestLocale(locale)

  const { isEnabled: previewing } = await draftMode()
  const post = await getPost(slug, locale, previewing)
  if (!post) {
    const destination = legacyPostDestination(slug, locale)
    if (destination) permanentRedirect(destination)
    notFound()
  }
  // en/th: a post lives only under its own language. Send the other locale to the real URL
  // (one canonical address per article) instead of rendering an empty translation.
  if (!previewing && !isDraftLocale(locale) && post.language && post.language !== locale) {
    permanentRedirect(`/${post.language}/post/${encodeURIComponent(slug)}`)
  }
  const postLang = isDraftLocale(locale) ? (post.language ?? 'en') : undefined
  const author = post.author && typeof post.author !== 'number' ? post.author : null
  const share = buildShareUrls(locale, slug)
  const postUrl = `${SITE_URL}/${locale}/post/${encodeURIComponent(slug)}`
  const ldCover = post.coverImage && typeof post.coverImage !== 'number' ? post.coverImage.url : null
  const ldCategory = post.category && typeof post.category !== 'number' ? post.category.title : null
  const blogName = tx(locale, 'ข่าวสาร', 'News')
  // Sidebar: Thai + Khmer (highest call volume); Burmese/Lao readers get their own line + Thai.
  const own = OWN_CHANNEL[locale]
  const sidebarCodes = own && own !== 'TH' && own !== 'KH' ? [own, 'TH'] : ['TH', 'KH']
  const sidebarHotlines = (await getHelpChannels(locale)).filter((h) => sidebarCodes.includes(h.code))

  return (
    <div className="bg-paper py-10 on-light">
      <JsonLd
        graph={[
          articleJsonLd({
            url: postUrl,
            headline: post.title,
            description: postDescription(post),
            image: ldCover,
            datePublished: post.publishedAt,
            dateModified: post.updatedAt,
            authorName: author?.name,
            inLanguage: post.language ?? locale,
            section: ldCategory,
          }),
          breadcrumbJsonLd([
            { name: 'LPN Foundation', path: `/${locale}` },
            { name: blogName, path: `/${locale}/blog` },
            { name: post.title, path: `/${locale}/post/${encodeURIComponent(slug)}` },
          ]),
        ]}
      />
      {previewing && (
        <div role="status" className="container-page mb-6">
          <p className="rounded bg-black px-4 py-3 text-base text-white">
            {tx(locale, 'โหมดตัวอย่าง: นี่คือฉบับร่างล่าสุด ยังไม่เผยแพร่', 'Preview mode: this is the latest draft, not published yet.')}{' '}
            {/* Plain <a>: this is a route handler, and <Link> would prefetch it and switch preview off. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/api/preview/exit" className="inline-flex min-h-11 items-center underline">
              {tx(locale, 'ออกจากโหมดตัวอย่าง', 'Exit preview')}
            </a>
          </p>
        </div>
      )}
      <article className="container-page">
        {/* Breadcrumb */}
        <nav aria-label={tx(locale, 'เส้นทางนำทาง', 'Breadcrumb')} className="mb-8">
          <Link
            href="/blog"
            className="t-label inline-flex min-h-11 items-center gap-2 text-black/70 transition-colors hover:text-black"
          >
            ← {tx(locale, 'กลับไปที่บทความ', 'Back to Voices & Stories')}
          </Link>
        </nav>

        {/* my/km/lo: posts are shown in their original language — say so in the reader's language. */}
        {postLang && (
          <p role="note" className="mb-6 rounded border border-black/15 bg-white px-4 py-3 text-base text-black/80">
            {postLang === 'th'
              ? tx(locale, 'บทความนี้เป็นภาษาไทย', 'This article is in Thai.')
              : tx(locale, 'บทความนี้เป็นภาษาอังกฤษ', 'This article is in English.')}
          </p>
        )}

        {/* Post header */}
        <header className="relative isolate overflow-hidden rounded bg-black p-8 text-white md:p-12">          <div className="relative z-10 flex min-h-[180px] flex-col justify-end">
            {post.category && typeof post.category !== 'number' && (
              <span className="glass-tag mb-5 inline-flex w-fit px-3 py-1">
                {post.category.title}
              </span>
            )}
            <h1 className="t-display-sm text-white" lang={postLang}>{post.title}</h1>
            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
              {author && (
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white"
                    aria-hidden="true"
                  >
                    {author.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-sm font-bold text-white">{author.name}</span>
                </div>
              )}
              {author && post.publishedAt && <span className="text-white/30">·</span>}
              {post.publishedAt && (
                <time dateTime={post.publishedAt} className="text-sm font-semibold text-white/80">
                  {new Date(post.publishedAt).toLocaleDateString(dateLocale(locale), {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </time>
              )}
            </div>
          </div>
        </header>

        {/* Featured image */}
        {/* Cover is shown only when the body has no image of its own, so a post never shows the same photo twice. */}
        {post.coverImage && typeof post.coverImage !== 'number' && !hasInlineImage(post.content) ? (
          <div className="relative my-10 overflow-hidden rounded shadow-md">
            {/* No tint overlay: the design-system token layer maps bg-black/5 to an opaque surface colour,
                which painted over the whole cover (2026-11-16). No hover motion either (guardrails). */}
            <MediaImage
              media={post.coverImage}
              className="max-h-[480px] w-full object-cover"
              sizes="(max-width:768px) 100vw, 1200px"
              priority
            />
          </div>
        ) : null}

        {/* Body + action sidebar */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Article body */}
          <div className="rounded border border-black/8 bg-white p-6 shadow-xs lg:col-span-8 md:p-10">
            <div lang={postLang}>
              <RichText data={post.content} className="prose-lpn text-black/85" />
            </div>

            {/* Share row */}
            <div className="mt-12 flex items-center justify-between border-t border-black/10 pt-6">
              <span className="t-label text-black/70">
                {tx(locale, 'แชร์บทความนี้', 'Share this Story')}
              </span>
              <div className="flex gap-2">
                <a
                  href={share.facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on Facebook"
                  className="tactile-icon-btn-light h-11 w-11 text-xs font-semibold"
                >
                  FB
                </a>
                <a
                  href={share.x}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on X"
                  className="tactile-icon-btn-light h-11 w-11 text-xs font-semibold"
                >
                  X
                </a>
              </div>
            </div>
          </div>

          {/* LPN action sidebar */}
          <aside className="flex flex-col gap-6 lg:col-span-4">
            {/* Donation CTA */}
            <div className="glass-dark relative overflow-hidden rounded p-7">
              <span className="absolute top-0 left-0 h-1.5 w-12 bg-current" aria-hidden="true" />
              <span className="t-label text-current/70">
                {tx(locale, 'ยืนหยัดร่วมกับ LPN', 'Stand With Us')}
              </span>
              <h2 className="t-h3 mt-4">
                {tx(locale, 'ร่วมยุติการค้ามนุษย์และคุ้มครองสิทธิ์แรงงาน', 'End Human Trafficking & Protect Workers')}
              </h2>
              <p className="mt-4 text-xs leading-relaxed text-white/70">
                {tx(locale, 'มูลนิธิ LPN ดำเนินงานเพื่อช่วยเหลือแรงงานที่ถูกบังคับ ยุติการค้าทาสสมัยใหม่ และสร้างความมั่นใจในสิทธิความเป็นมนุษย์ที่เท่าเทียม', 'LPN Foundation works tirelessly to rescue abused workers, combat modern slavery, and secure justice for migrant communities.')}
              </p>
              <ButtonLink href="/donate" variant="primary" className="mt-6 w-full">
                {tx(locale, 'ร่วมบริจาคสนับสนุน', 'Support Our Mission')}
              </ButtonLink>
            </div>

            {/* Hotline card */}
            <div className="card p-7">
              <h2 className="t-label text-black">{tx(locale, 'ต้องการความช่วยเหลือ?', 'Need Assistance?')}</h2>
              <p className="mt-3 text-xs leading-relaxed text-black/60">
                {tx(locale, 'ติดต่อ LPN ผ่านหมายเลขตามภาษาที่ต้องการ หากโทรไม่ติด สามารถดูช่องทางอื่นได้ในหน้าขอความช่วยเหลือ', 'Contact LPN using the number for your language. If a call does not connect, find other channels on Get Help.')}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                {sidebarHotlines.map((h) => (
                  <a
                    key={h.code}
                    href={telHref(h.phone)}
                    className="tactile-well flex min-h-11 items-center justify-between p-3 text-xs font-bold text-black transition-transform"
                  >
                    <span className="flex items-center gap-2">
                      <span className="tactile-badge h-6 w-6 text-xs font-semibold text-black">
                        {h.code}
                      </span>
                      <span>{tx(locale, h.langTh, h.langEn)}</span>
                    </span>
                    <span className="text-xs font-bold text-black">{h.phone}</span>
                  </a>
                ))}
              </div>
              <MarkLink href="/contact" className="mt-5 text-black">
                {tx(locale, 'ดูช่องทางช่วยเหลือทั้งหมด', 'All support channels')} →
              </MarkLink>
            </div>

            {/* Email */}
            <div className="px-1">
              <a
                href={`mailto:${OFFICE.email}`}
                className="t-label inline-flex min-h-11 items-center text-black/70 transition-colors hover:text-black"
              >
                {OFFICE.email} →
              </a>
            </div>
          </aside>
        </div>
      </article>
    </div>
  )
}
