import { getLocale } from 'next-intl/server'
import { Phone } from '@phosphor-icons/react/ssr'
import type { Locale } from '@/i18n/routing'
import { ButtonLink, Container } from '@/components/ui'
import { getHelpChannels, NATIVE_LANGUAGES } from '@/lib/help-channels'
import { telHref } from '@/lib/content'
import { tx } from '@/i18n/tx'

/** 404 inside the normal header/footer, in the reader's language, with a way to reach LPN. */
export default async function NotFound() {
  const locale = (await getLocale()) as Locale
  const channels = await getHelpChannels(locale)
  return (
    <section className="section bg-white text-black on-light">
      <Container>
        <p className="eyebrow text-black/70">404</p>
        <h1 className="t-display-sm mt-5">{tx(locale, 'ไม่พบหน้านี้', 'Page not found')}</h1>
        <p className="t-lede mt-5 max-w-2xl text-black/80">
          {tx(locale, 'ลิงก์อาจเก่าหรือพิมพ์ผิด ถ้าต้องการความช่วยเหลือ โทรหา LPN ได้เลย', 'The link may be old or mistyped. If you need help, you can call LPN now.')}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/get-help" variant="primary">{tx(locale, 'ขอความช่วยเหลือ', 'Get help')}</ButtonLink>
          <ButtonLink href="/" variant="ghostDark">{tx(locale, 'กลับหน้าแรก', 'Back to home')}</ButtonLink>
        </div>
        <ul className="mt-10 grid max-w-3xl gap-2 sm:grid-cols-2">
          {channels.map((c) => (
            <li key={c.code}>
              <a href={telHref(c.phone)} className="flex min-h-14 items-center gap-3 rounded-(--radius-control) border border-black/40 bg-white px-4 py-2 font-semibold hover:border-black dark:border-white/40 dark:hover:border-white">
                <Phone size={22} aria-hidden="true" className="shrink-0" />
                <span className="flex-1" lang={NATIVE_LANGUAGES[c.code]?.lang}>{NATIVE_LANGUAGES[c.code]?.label}</span>
                <span className="whitespace-nowrap font-bold">{c.phone}</span>
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
