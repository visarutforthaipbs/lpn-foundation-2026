import { RichText as LexicalRichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Media } from '@/payload-types'
import { MediaImage } from './MediaImage'

/**
 * Body images go through next/image (resized, lazy). Payload's default converter prints the ORIGINAL
 * upload in a plain <img>: phones downloaded up to 8.6 MB per post, and because React preloads
 * non-lazy images found in a prefetched page, /blog pulled 20 MB of article photos on scroll.
 */
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  upload: (args) => {
    const media = args.node.value as Media | number | string | null
    const optimizable =
      media && typeof media === 'object' && media.mimeType?.startsWith('image/') && media.url?.startsWith('/api/media/file/')
    if (!optimizable) {
      const fallback = defaultConverters.upload
      return typeof fallback === 'function' ? fallback(args) : null
    }
    const alt = (args.node.fields as { alt?: string } | undefined)?.alt || media.alt || ''
    return <MediaImage media={media} alt={alt} sizes="(min-width: 768px) 672px, 100vw" className="h-auto max-w-full" />
  },
})

/** Renders Payload Lexical rich-text content with the LPN prose styles. */
export function RichText({
  data,
  className = '',
}: {
  data?: SerializedEditorState | null
  className?: string
}) {
  if (!data) return null
  return <LexicalRichText data={data} converters={converters} className={`prose-lpn ${className}`} />
}
