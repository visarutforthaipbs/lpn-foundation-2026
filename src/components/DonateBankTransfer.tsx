'use client'

import { useState } from 'react'
import { Bank, Check, Copy, Globe } from '@phosphor-icons/react'
import { useTx } from '@/i18n/tx-client'
import type { Locale } from '@/i18n/routing'
import type { BankAccount } from '@/components/DonationChannelPreview'

/**
 * Live donate block: the verified foundation account (Footer global, approver-only fields) shown for
 * Thai transfers and, with the SWIFT code, for international wires — the same channel the Wix site used.
 * No amounts, QR or checkout until LPN confirms PromptPay / a giving partner.
 */
function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false)
  return <button type="button" onClick={() => { void navigator.clipboard?.writeText(text.replace(/[^0-9A-Za-z]/g, '')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 border border-black/25 px-3 text-sm font-semibold" aria-live="polite">
    {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied ? copiedLabel : label}
  </button>
}

export function DonateBankTransfer({ locale, bank }: { locale: Locale; bank: BankAccount }) {
  const tx = useTx()
  const copy = tx(locale, 'คัดลอก', 'Copy')
  const copied = tx(locale, 'คัดลอกแล้ว', 'Copied')
  const rows = (withSwift: boolean) => ([
    [tx(locale, 'ชื่อบัญชี', 'Account name'), bank.accountName],
    [tx(locale, 'ชื่อธนาคาร', 'Bank'), bank.bank],
    ...(bank.branch ? [[tx(locale, 'สาขา', 'Branch'), bank.branch]] : []),
    [tx(locale, 'เลขที่บัญชี', 'Account number'), bank.accountNumber, 'copy'],
    ...(withSwift && bank.swift ? [[tx(locale, 'SWIFT Code (โอนจากต่างประเทศ)', 'SWIFT code (international transfers)'), bank.swift, 'copy']] : []),
  ] as string[][])

  const list = (withSwift: boolean) => <dl className="mt-6 divide-y divide-black/10 border-y border-black/10">{rows(withSwift).map(([label, value, c]) => <div key={label} className="flex items-center justify-between gap-4 py-4"><div className="min-w-0"><dt className="text-sm text-black/65">{label}</dt><dd className={`mt-1 break-words font-semibold ${c ? 'text-xl tabular-nums tracking-wide' : ''}`}>{value}</dd></div>{c && <CopyButton text={value} label={copy} copiedLabel={copied} />}</div>)}</dl>

  return <div id="giving-channels" className="scroll-mt-44">
    <h2 className="t-h2 max-w-3xl">{tx(locale, 'โอนเงินเข้าบัญชีมูลนิธิ', 'Give by bank transfer')}</h2>
    <p className="mt-4 max-w-2xl leading-relaxed text-black/75">{tx(locale, 'เงินบริจาคของคุณสนับสนุนงานช่วยเหลือ งานป้องกันการค้ามนุษย์ และงานรณรงค์สิทธิแรงงานของ LPN โดยตรง', 'Your gift directly supports LPN’s assistance, trafficking-prevention, and labour-rights advocacy work.')}</p>
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <section className="border border-black/15 bg-white p-6 sm:p-9" aria-labelledby="give-th">
        <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center bg-black text-white"><Bank size={26} aria-hidden="true" /></span><div><h3 id="give-th" className="text-xl font-bold sm:text-2xl">{tx(locale, 'ในประเทศไทย', 'In Thailand')}</h3><p className="mt-1 text-sm text-black/65">{tx(locale, 'โอนผ่านแอปธนาคารหรือตู้ ATM', 'From your banking app or an ATM')}</p></div></div>
        {list(false)}
      </section>
      <section className="border border-black/15 bg-white p-6 sm:p-9" aria-labelledby="give-intl">
        <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center bg-black text-white"><Globe size={26} aria-hidden="true" /></span><div><h3 id="give-intl" className="text-xl font-bold sm:text-2xl">{tx(locale, 'จากต่างประเทศ', 'Internationally')}</h3><p className="mt-1 text-sm text-black/65">{tx(locale, 'โอนเงินระหว่างประเทศด้วยรหัส SWIFT', 'International wire using the SWIFT code')}</p></div></div>
        {list(true)}
      </section>
    </div>
  </div>
}
