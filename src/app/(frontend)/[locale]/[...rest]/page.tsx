import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'

/** Unknown deeper paths (/th/a/b) land here so they get the localized not-found page, not Next's bare one. */
export default async function UnknownPath(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params
  setRequestLocale(locale)
  notFound()
}
