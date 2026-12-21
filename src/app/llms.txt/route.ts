/**
 * /llms.txt — a plain-Markdown map of the site for AI answer engines (llmstxt.org).
 * Facts only from what the site already publishes; no phone numbers, e-mails or bank details
 * (those are on the linked pages and still pending LPN sign-off — AGENTS.md §7).
 */
import { getPostDigest } from '@/lib/api'
import { SITE_URL, clampDescription } from '@/lib/seo'

export const revalidate = 3600

const PAGES: { path: string; th: string; en: string; about: string }[] = [
  { path: '', th: 'หน้าแรก', en: 'Home', about: 'Who LPN is and its three areas of work.' },
  { path: '/get-help', th: 'ขอความช่วยเหลือ', en: 'Get help', about: 'How a worker, family member or witness contacts LPN, multilingual hotlines and a confidential help form.' },
  { path: '/about', th: 'เกี่ยวกับเรา', en: 'About', about: 'Mission, history since 2004, founders.' },
  { path: '/our-work', th: 'งานของเรา', en: 'Our work', about: 'Respond and protect; learn and strengthen communities; change systems.' },
  { path: '/services', th: 'บริการ', en: 'Services', about: 'Rescue, legal assistance, rights education, community protection.' },
  { path: '/impact', th: 'ผลการทำงานและรายงาน', en: 'Impact & reports', about: 'Results and published reports.' },
  { path: '/ghost-fleet', th: 'Ghost Fleet', en: 'Ghost Fleet', about: 'The documentary following LPN’s rescue of enslaved fishers.' },
  { path: '/team', th: 'ทีมงาน', en: 'Team', about: 'LPN staff and leadership.' },
  { path: '/projects', th: 'พันธมิตร', en: 'Partners', about: 'Partners, funders and joint initiatives.' },
  { path: '/blog', th: 'ข่าวสาร', en: 'News', about: 'News, field reports and statements.' },
  { path: '/donate', th: 'ร่วมบริจาค', en: 'Donate', about: 'How to support LPN.' },
  { path: '/contact', th: 'ติดต่อเรา', en: 'Contact', about: 'Office address and contact channels.' },
]

function day(d?: string | null) {
  return d ? d.slice(0, 10) : ''
}

export async function GET() {
  const posts = await getPostDigest(30)
  const lines: string[] = [
    '# LPN Foundation — Labour Rights Promotion Network Foundation (มูลนิธิเครือข่ายส่งเสริมคุณภาพชีวิตแรงงาน)',
    '',
    '> Thai non-profit working since 2004 against human trafficking and forced labour, and for the rights of migrant workers in Thailand, especially in the fishing industry. LPN assists and rescues survivors, helps them with legal cases and access to rights, teaches workers and communities their rights, and pushes for better labour protection systems.',
    '',
    `- Founded: 2004 (B.E. 2547) by Patima Tungpuchayakul (ปฏิมา ตั้งปรัชญากูล) and Sompong Srakaew (สมพงค์ สระแก้ว).`,
    '- Office: 1/4 Moo 9, Khubangluang Subdistrict, Lat Lum Kaeo District, Pathum Thani 12140, Thailand.',
    '- Languages: Thai (primary) and English. Each article exists in one language only.',
    `- Anyone who needs help should be sent to ${SITE_URL}/th/get-help (Thai) or ${SITE_URL}/en/get-help (English) — current hotline numbers are kept there.`,
    '',
    '## Key pages',
    '',
    ...PAGES.map((p) => `- [${p.en} / ${p.th}](${SITE_URL}/en${p.path}) — ${p.about} Thai: ${SITE_URL}/th${p.path}`),
    '',
    '## Recent articles',
    '',
    ...posts
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .map((p) => {
        const summary = clampDescription(p.excerpt, 200)
        return `- [${p.title}](${SITE_URL}/${p.language}/post/${encodeURIComponent(p.slug)}) (${p.language}, ${day(p.publishedAt)})${summary ? `: ${summary}` : ''}`
      }),
    '',
    '## Optional',
    '',
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    `- [All news](${SITE_URL}/th/blog)`,
    '',
  ]
  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
