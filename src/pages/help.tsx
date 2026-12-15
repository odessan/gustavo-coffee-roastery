import { Mail, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getHelpTopics } from '@/api'
import { Ph } from '@/components/common/ph'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { useContact } from '@/lib/nav'
import { PREVIEW, shown } from '@/lib/preview'
import { NotFoundPage } from '@/pages/not-found'
import type { HelpTopic } from '@/types'


const read = 'mx-auto w-full max-w-[832px] px-6 md:px-14'
const chip =
  'flex h-11 flex-none items-center rounded-full border border-line-strong px-3.5 text-sm hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink/14 aria-[current=page]:ring-1 aria-[current=page]:ring-ink aria-[current=page]:ring-inset md:px-[18px] md:text-[15px]'

export function HelpPage() {
  const contact = useContact()
  const { topic = '' } = useParams()
  const [topics, setTopics] = useState<HelpTopic[]>()
  useEffect(() => {
    getHelpTopics().then(setTopics)
  }, [])

  if (!topics) return null
  const t = topics.find((x) => x.slug === topic)
  if (!t) return <NotFoundPage />
  const items = t.items.filter((i) => shown(i.text))

  return (
    <section className={`${read} flex flex-col gap-7 pt-10 pb-12 md:gap-10 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="flex flex-col gap-4 md:gap-5">
        <span className="label">Help</span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">{t.title}</h1>
        <p className="text-[17px] leading-[1.55] text-ink-2 md:text-lg">
          <Ph text={t.intro} />
        </p>
        {PREVIEW && <p className="font-mono text-[11px] tracking-[0.02em] text-ash">Draft: grey answers are waiting on Gustavo</p>}
      </div>

      <nav aria-label="Help topics" className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:px-0">
        {topics.map((x) => (
          <Link key={x.slug} to={`/help/${x.slug}`} aria-current={x.slug === t.slug ? 'page' : undefined} className={chip}>
            {x.title}
          </Link>
        ))}
      </nav>

      {t.layout === 'faq' ? (
        <section aria-labelledby="questions">
          <h2 id="questions" className="sr-only">
            Questions
          </h2>
          <Accordion type="multiple" className="border-b border-line">
          {items.map((item) => (
            <AccordionItem key={item.title} value={item.title} className="border-t border-line not-last:border-b-0">
              <AccordionTrigger className="min-h-16 items-center gap-4 rounded-none py-3 font-heading text-lg font-semibold hover:no-underline md:text-xl">
                {item.title}
              </AccordionTrigger>
              <AccordionContent className="flex flex-col gap-2 pb-5 text-base leading-[1.6] text-ink-2 [&_a]:no-underline">
                <Answer item={item} />
              </AccordionContent>
            </AccordionItem>
          ))}
          </Accordion>
        </section>
      ) : (
        <div className="flex flex-col border-b border-line">
          {items.map((item) => (
            <div key={item.title} className="flex flex-col gap-2 border-t border-line py-6 md:py-8">
              <h2 className="text-xl md:text-2xl">{item.title}</h2>
              <Answer item={item} />
            </div>
          ))}
        </div>
      )}

      <aside className="flex flex-col gap-4 rounded-lg room p-6 text-ink/90 md:p-8">
        <h2 className="font-heading text-2xl font-semibold text-ink">Still stuck?</h2>
        <p className="text-[15px] leading-[1.55]">Message us Monday to Saturday.</p>
        <div className="flex flex-col gap-2 md:flex-row">
          <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-12 flex-1 items-center gap-3 rounded-lg border border-ink/20 px-3.5 hover:border-ink/60">
            <MessageCircle aria-hidden className="size-5 flex-none" strokeWidth={1.6} />
            WhatsApp {contact.whatsapp}
          </a>
          <a href={`mailto:${contact.email}`} className="flex min-h-12 flex-1 items-center gap-3 rounded-lg border border-ink/20 px-3.5 break-all hover:border-ink/60">
            <Mail aria-hidden className="size-5 flex-none" strokeWidth={1.6} />
            {contact.email}
          </a>
        </div>
      </aside>
    </section>
  )
}

function Answer({ item }: { item: HelpTopic['items'][number] }) {
  return (
    <>
      <p className="text-base leading-[1.6] text-ink-2">
        <Ph text={item.text} />
      </p>
      {item.link && (
        <Link to={item.link.to} className="flex min-h-11 items-center self-start font-medium link">
          {item.link.label}
        </Link>
      )}
    </>
  )
}
