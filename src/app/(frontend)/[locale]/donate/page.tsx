import Image from 'next/image'
import { setRequestLocale } from 'next-intl/server'
import { ArrowDown, GraduationCap, Lifebuoy, Scales } from '@phosphor-icons/react/ssr'
import type { Locale } from '@/i18n/routing'
import type { BankAccount } from '@/components/DonationChannelPreview'
import { DonateBankTransfer } from '@/components/DonateBankTransfer'
import { ButtonLink, Container, Section } from '@/components/ui'
import { getFooter, getPage } from '@/lib/api'
import { buildMetadata } from '@/lib/seo'
import { tx, draftDict } from '@/i18n/tx'
import { TxProvider } from '@/i18n/tx-client'

export async function generateMetadata(props: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await props.params
  const page = await getPage('donate', locale)
  return buildMetadata({
    locale,
    path: '/donate',
    title: page?.meta?.title || (tx(locale, 'สนับสนุน LPN', 'Support LPN')),
    description: tx(locale, 'สนับสนุนงานช่วยเหลือแรงงาน การสร้างความรู้ และการเปลี่ยนแปลงระบบของ LPN', 'Support LPN’s worker assistance, community learning, and systems change.'),
  })
}

// Bank transfer details come from the CMS (Site → Footer, approver-only fields). The Footer afterRead hook
// returns them only when every bank + verification field is filled, so an unverified account never shows.
// The branch lives inside `bankName` ("ธนาคารกรุงไทย สาขาจามจุรีสแควร์" / "Krungthai Bank, Chamchuri Square branch").
function splitBranch(bankName: string): { bank: string; branch?: string } {
  const th = bankName.match(/^(.*?)\s*สาขา\s*(.+)$/)
  if (th) return { bank: th[1].trim(), branch: th[2].trim() }
  const en = bankName.match(/^(.*?),\s*(.+?)\s+branch$/i)
  if (en) return { bank: en[1].trim(), branch: en[2].trim() }
  return { bank: bankName }
}

async function bankAccount(locale: Locale): Promise<BankAccount | null> {
  try {
    const f = await getFooter(locale)
    if (!f?.bankAccountName || !f.bankName || !f.bankAccountNumber) return null
    return { accountName: f.bankAccountName, ...splitBranch(f.bankName), accountNumber: f.bankAccountNumber, swift: f.bankSwift ?? undefined }
  } catch {
    return null
  }
}

export default async function DonatePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const bank = await bankAccount(locale)
  const streams = tx(locale, [
    [Lifebuoy, 'ช่วยเหลือและคุ้มครอง', '/images/fisher-protection.jpg'],
    [GraduationCap, 'เรียนรู้กับชุมชน', '/images/field-action.jpg'],
    [Scales, 'เปลี่ยนแปลงระบบ', '/images/mou-signing.jpg'],
  ] as const, [
    [Lifebuoy, 'Respond and protect', '/images/fisher-protection.jpg'],
    [GraduationCap, 'Learn with communities', '/images/field-action.jpg'],
    [Scales, 'Build fairer systems', '/images/mou-signing.jpg'],
  ] as const)

  return <>
    <section className="bg-black text-white"><Container className="grid lg:grid-cols-[1.1fr_1fr]">
      <div className="py-12 pr-0 sm:py-16 lg:pr-12">
        <p className="eyebrow text-white/70">{tx(locale, 'สนับสนุน LPN', 'Support LPN')}</p>
        <h1 className="mt-5 max-w-2xl text-4xl leading-tight font-semibold sm:text-5xl xl:text-6xl">{tx(locale, 'เคียงข้างแรงงานและครอบครัว', 'Stand beside workers and families.')}</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{tx(locale, 'ช่วยให้การคุ้มครอง ความรู้ และโอกาสเข้าถึงคนที่ต้องการ เลือกช่องทางที่เหมาะกับคุณ', 'Help make protection, knowledge, and opportunity reachable. Choose the giving channel that works for you.')}</p>
        <div className="mt-7"><ButtonLink href="#giving-channels" variant="primary">{tx(locale, 'เลือกช่องทางบริจาค', 'Choose how to give')}<ArrowDown size={20} aria-hidden="true" /></ButtonLink></div>
      </div>
      <div className="relative min-h-60 lg:my-8"><Image src="/images/community-outreach.jpg" alt={tx(locale, 'การทำงานกับชุมชนของ LPN', 'LPN working with communities')} fill priority sizes="(max-width: 1023px) 100vw, 45vw" className="object-cover" /></div>
    </Container></section>

    <Section tone="paper"><Container>{bank
      ? <TxProvider dict={draftDict(locale)}><DonateBankTransfer locale={locale} bank={bank} /></TxProvider>
      : <div id="giving-channels" className="scroll-mt-44 max-w-2xl"><h2 className="t-h2">{tx(locale, 'ติดต่อ LPN เพื่อบริจาค', 'Contact LPN to give')}</h2><p className="mt-4 leading-relaxed text-black/75">{tx(locale, 'ติดต่อทีม LPN เพื่อรับข้อมูลบัญชีมูลนิธิ', 'Contact the LPN team for the foundation’s account details.')}</p><div className="mt-6"><ButtonLink href="/contact" variant="solidDark">{tx(locale, 'คุยกับ LPN', 'Talk with LPN')}</ButtonLink></div></div>}
    </Container></Section>

    <Section><Container>
      <div className="flex flex-wrap items-end justify-between gap-5"><h2 className="t-h2 max-w-2xl">{tx(locale, 'การสนับสนุนหนึ่งครั้ง เชื่อมงานสามด้าน', 'One gift supports three kinds of work.')}</h2><ButtonLink href="/impact" variant="ghostDark">{tx(locale, 'ดูผลการทำงานและรายงาน', 'Explore impact and reports')}</ButtonLink></div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">{streams.map(([Icon, title, image]) => <article key={title} className="bg-paper"><div className="relative aspect-3/2">{image ? <Image src={image} alt="" fill sizes="(max-width: 767px) 100vw, 33vw" className="object-cover" /> : <div className="flex h-full flex-col items-center justify-center gap-5 bg-black p-6 text-white"><Scales size={64} className="text-brand-yellow" aria-hidden="true" /><p className="text-center text-sm font-semibold">{tx(locale, 'หลักฐาน → เสียงของแรงงาน → การเปลี่ยนแปลง', 'Evidence → Worker voice → Change')}</p></div>}</div><div className="flex items-center gap-3 border-t-4 border-current p-5"><Icon size={23} aria-hidden="true" /><h3 className="text-xl font-semibold">{title}</h3></div></article>)}</div>
      <p className="mt-5 max-w-2xl text-sm leading-relaxed text-black/65">{tx(locale, 'อยากสนับสนุนโครงการใดโครงการหนึ่งโดยเฉพาะ ติดต่อ LPN เพื่อสอบถามว่าตอนนี้มีโครงการใดกำลังระดมทุน', 'Want to sponsor a specific project? Contact LPN to hear which projects are currently seeking funding.')}</p>
    </Container></Section>

    <Section tone="dark" tight><Container className="flex flex-wrap items-center justify-between gap-6"><div><p className="eyebrow text-white/70">{tx(locale, 'องค์กรและพันธมิตร', 'Institutions and partners')}</p><h2 className="t-h3 mt-4 text-white">{tx(locale, 'ร่วมสนับสนุนงานระยะยาว', 'Build a longer-term partnership')}</h2></div><ButtonLink href="/contact" variant="ghostLight">{tx(locale, 'คุยกับ LPN', 'Talk with LPN')}</ButtonLink></Container></Section>

  </>
}
