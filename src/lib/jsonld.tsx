/**
 * schema.org JSON-LD for search + answer engines (Google, Bing, ChatGPT/Perplexity/Claude search).
 * Facts here must already be public on the site — never add phone numbers, emails, bank details
 * or numbers LPN has not signed off (AGENTS.md §7). Organization/WebSite render once per page
 * from the locale layout; Article + BreadcrumbList render on post pages.
 */
import type { Locale } from '@/i18n/routing'
import { OFFICE, SOCIALS } from '@/lib/content'
import { SITE_URL, absoluteUrl, clampDescription } from '@/lib/seo'

export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

type Json = Record<string, unknown>

const ORG_DESCRIPTION: Record<'th' | 'en', string> = {
  th: 'มูลนิธิเครือข่ายส่งเสริมคุณภาพชีวิตแรงงาน (LPN) องค์กรไม่แสวงหากำไรที่ทำงานด้านสิทธิแรงงานข้ามชาติในประเทศไทยตั้งแต่ปี 2547 ช่วยเหลือผู้เสียหายจากการค้ามนุษย์และแรงงานบังคับ โดยเฉพาะแรงงานประมง ให้ความรู้ด้านสิทธิ และผลักดันให้ระบบคุ้มครองแรงงานดีขึ้น',
  en: 'Labour Rights Promotion Network Foundation (LPN) is a Thai non-profit that has worked on migrant workers’ rights in Thailand since 2004 — assisting survivors of human trafficking and forced labour, especially in the fishing industry, teaching workers their rights, and pushing for stronger labour protection systems.',
}

export function organizationJsonLd(locale: Locale): Json {
  const lang = locale === 'th' ? 'th' : 'en'
  return {
    '@type': 'NGO',
    '@id': ORG_ID,
    name: OFFICE.nameEn,
    alternateName: ['LPN', 'LPN Foundation', OFFICE.nameTh],
    url: `${SITE_URL}/${lang}`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/logos/lpn-logo-black.png`,
      width: 1610,
      height: 1185,
    },
    image: `${SITE_URL}/images/lpn-share.png`,
    description: ORG_DESCRIPTION[lang],
    foundingDate: '2004',
    founder: [
      { '@type': 'Person', name: 'Patima Tungpuchayakul', alternateName: 'ปฏิมา ตั้งปรัชญากูล' },
      { '@type': 'Person', name: 'Sompong Srakaew', alternateName: 'สมพงค์ สระแก้ว' },
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: '1/4 Moo 9, Khubangluang Subdistrict',
      addressLocality: 'Lat Lum Kaeo District',
      addressRegion: 'Pathum Thani',
      postalCode: '12140',
      addressCountry: 'TH',
    },
    areaServed: { '@type': 'Country', name: 'Thailand' },
    knowsAbout: [
      'Human trafficking',
      'Forced labour',
      'Migrant workers’ rights',
      'Labour rights in the Thai fishing industry',
      'Victim assistance and rescue',
      'Labour rights education',
    ],
    sameAs: SOCIALS.map((s) => s.url),
  }
}

export function websiteJsonLd(): Json {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: 'LPN Foundation',
    alternateName: OFFICE.nameTh,
    inLanguage: ['th', 'en'],
    publisher: { '@id': ORG_ID },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Json {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function articleJsonLd(input: {
  url: string
  headline: string
  description?: string | null
  image?: string | null
  datePublished?: string | null
  dateModified?: string | null
  authorName?: string | null
  inLanguage: string
  section?: string | null
}): Json {
  return {
    '@type': 'NewsArticle',
    '@id': `${input.url}#article`,
    mainEntityOfPage: input.url,
    url: input.url,
    // Google truncates headline past 110 characters.
    headline: input.headline.length > 110 ? `${input.headline.slice(0, 109)}…` : input.headline,
    name: input.headline,
    description: clampDescription(input.description, 300),
    image: input.image ? [absoluteUrl(input.image)] : [`${SITE_URL}/images/lpn-share.png`],
    datePublished: input.datePublished ?? undefined,
    dateModified: input.dateModified ?? input.datePublished ?? undefined,
    inLanguage: input.inLanguage,
    articleSection: input.section ?? undefined,
    author: input.authorName ? { '@type': 'Person', name: input.authorName } : { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': WEBSITE_ID },
  }
}

/** One <script type="application/ld+json"> with an @graph. `<` is escaped so CMS text can't close the tag. */
export function JsonLd({ graph }: { graph: Json[] }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
