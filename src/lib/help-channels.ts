import type { Locale } from '@/i18n/routing'
import { HOTLINES } from './content'
import { getFooter } from './api'

type ChannelCode = (typeof HOTLINES)[number]['code']

/** Each language's own name, for people looking for their number on a page they cannot read. */
export const NATIVE_LANGUAGES: Record<string, { label: string; lang: string }> = {
  TH: { label: 'ภาษาไทย', lang: 'th' },
  MM: { label: 'မြန်မာ', lang: 'my' },
  KH: { label: 'ភាសាខ្មែរ', lang: 'km' },
  LA: { label: 'ພາສາລາວ', lang: 'lo' },
}

/** The line that speaks the page's language. English pages keep the default order (Thai first). */
export const OWN_CHANNEL: Partial<Record<Locale, ChannelCode>> = { th: 'TH', my: 'MM', km: 'KH', lo: 'LA' }

/** Which line a CMS "language" label means (labels are typed by editors, in any language). */
export function channelCode(language: string | null | undefined): ChannelCode | undefined {
  const s = language ?? ''
  if (/burmese|myanmar|พม่า|เมียนมา|မြန်မာ/i.test(s)) return 'MM'
  if (/khmer|เขมร|กัมพูชา|ខ្មែរ/i.test(s)) return 'KH'
  if (/lao|ลาว|ລາວ/i.test(s)) return 'LA'
  if (/thai|ไทย/i.test(s)) return 'TH'
  return undefined
}

/** Stable sort: the reader's own language first. */
export function ownLanguageFirst<T extends { code?: string }>(locale: Locale, list: T[]): T[] {
  const own = OWN_CHANNEL[locale]
  return own ? [...list.filter((c) => c.code === own), ...list.filter((c) => c.code !== own)] : list
}

/** One CMS-backed source for the numbers shown on the main worker journey, reader's language first. */
export async function getHelpChannels(locale: Locale) {
  const footer = await getFooter(locale)
  return ownLanguageFirst(locale, HOTLINES.map((channel) => {
    const edited = footer.hotlines?.find((entry) => channelCode(entry.language) === channel.code)
    return { ...channel, phone: edited?.phone || channel.phone, verifiedAt: edited?.verifiedAt, verifiedBy: edited?.verifiedBy }
  }))
}
