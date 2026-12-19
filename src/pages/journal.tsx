import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Newspaper } from 'lucide-react'
import { getArticle, getArticles, getCoffees } from '@/api'
import { Empty } from '@/components/common/empty'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { ArticleCard } from '@/components/journal/article-card'
import { spillFor } from '@/lib/flavors'
import { labelSet, labelThumb } from '@/lib/label-image'
import type { Article, ArticleBlock, Coffee } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const read = 'mx-auto w-full max-w-[832px] px-6 md:px-14'
const categoryName = (c: string) => c.replace(/-/g, ' ')
const chip =
  'flex h-11 flex-none items-center rounded-full border border-line-strong px-3.5 text-sm capitalize hover:border-ink aria-[current=true]:border-ink aria-[current=true]:bg-ink/14 aria-[current=true]:ring-1 aria-[current=true]:ring-ink aria-[current=true]:ring-inset md:px-[18px] md:text-[15px]'

export function JournalPage() {
  const [articles, setArticles] = useState<Article[]>()
  const [params] = useSearchParams()
  const category = params.get('category')
  useEffect(() => {
    getArticles().then(setArticles)
  }, [])
  const categories = [...new Set(articles?.map((a) => a.category))]
  const shown = category ? articles?.filter((a) => a.category === category) : articles

  return (
    <section className={`${wrap} flex flex-col gap-7 pt-10 pb-12 md:gap-11 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="flex flex-col gap-4 md:gap-5">
        <span className="label">Journal</span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-[clamp(44px,5.8vw,88px)] md:leading-[0.98] md:tracking-[-0.035em]">
          Coffee stories
        </h1>
      </div>
      {articles?.length === 0 && (
        <Empty icon={Newspaper} title="No stories yet" action={<Link to="/shop">Browse coffee</Link>}>
          Nothing is published here yet. New stories will appear on this page.
        </Empty>
      )}
      {categories.length > 1 && (
        <nav aria-label="Categories" className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          <Link to="/journal" replace preventScrollReset aria-current={!category} className={chip}>
            All
          </Link>
          {categories.map((c) => (
            <Link key={c} to={`/journal?category=${c}`} replace preventScrollReset aria-current={category === c} className={chip}>
              {categoryName(c)}
            </Link>
          ))}
        </nav>
      )}
      <div className="grid gap-10 empty:hidden md:grid-cols-3 md:gap-7">
        {shown?.map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </section>
  )
}

export function ArticlePage() {
  const { slug = '' } = useParams()
  const [loaded, setLoaded] = useState<{ slug: string; article: Article | null }>()
  const [articles, setArticles] = useState<Article[]>([])
  const [coffees, setCoffees] = useState<Coffee[]>([])

  useEffect(() => {
    getArticle(slug).then((a) => setLoaded({ slug, article: a ?? null }))
  }, [slug])
  useEffect(() => {
    getArticles().then(setArticles)
    getCoffees().then(setCoffees)
  }, [])

  const a = loaded?.slug === slug ? loaded.article : undefined
  if (a === undefined) return null
  if (a === null) {
    return (
      <section className={`${read} flex flex-col gap-4 py-16 md:py-24`}>
        <span className="label">Journal</span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">Story not found</h1>
        <Link to="/journal" className="flex min-h-11 items-center font-medium link">
          See all stories
        </Link>
      </section>
    )
  }

  const bySlug = (s: string) => coffees.find((c) => c.slug === s)
  const taste = (a.coffees ?? []).flatMap((s) => bySlug(s) ?? [])
  const more = articles.filter((x) => x.slug !== a.slug).slice(0, 2)

  return (
    <article className="pb-12 md:pb-[clamp(96px,10vw,160px)]">
      <header className={`${read} flex flex-col gap-3.5 pt-10 pb-6 md:gap-[22px] md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(40px,5vw,64px)]`}>
        <nav aria-label="Breadcrumb" className="label">
          <Link to="/journal" className="hit hover:text-ink">
            Journal
          </Link>
          {' / '}
          <Link to={`/journal?category=${a.category}`} className="hit link">
            {categoryName(a.category)}
          </Link>
        </nav>
        <h1 className="text-4xl leading-[1.04] tracking-[-0.025em] md:text-[clamp(40px,4.6vw,64px)] md:leading-[1.02] md:tracking-[-0.03em]">
          {a.title}
        </h1>
        <p className="text-[17px] leading-[1.55] text-ink-2 md:text-xl md:leading-[1.6]">{a.excerpt}</p>
        <div className="flex items-center gap-2.5 text-[13px] text-ink-2 md:gap-3 md:text-sm">
          <span aria-hidden className="size-8 flex-none rounded-full border border-dashed border-line-strong bg-sand md:size-9" />
          <span>
            {a.author ?? '[Author]'}, {a.date ?? '[Date]'}, {a.readingMinutes} min read
          </span>
        </div>
      </header>
      <div className="md:mx-auto md:max-w-[1360px] md:px-14">
        <PhotoPlaceholder className="h-70 rounded-none border-x-0 md:aspect-[21/9] md:h-auto md:rounded-lg md:border-x">
          {a.photo ?? `[Photo: ${a.title}]`}
        </PhotoPlaceholder>
      </div>

      <div className={`${read} flex flex-col gap-6 pt-10 md:gap-[26px] md:pt-[clamp(56px,6vw,96px)]`}>
        {a.body ? (
          a.body.map((b, i) => <Block key={i} block={b} coffee={b.type === 'coffee' ? bySlug(b.slug) : undefined} />)
        ) : (
          <p className="text-[17px] leading-[1.7] text-ash md:text-[19px] md:leading-[1.75]">[Article to write]</p>
        )}
      </div>

      {taste.length > 0 && (
        <section className={`${wrap} flex flex-col gap-[22px] pt-18 md:gap-7 md:pt-[clamp(80px,9vw,144px)]`}>
          <h2 className="label">Taste the difference</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-7">
            {taste.map((c, i) => (
              <li key={c.slug} className={i > 1 ? 'hidden md:block' : ''}>
                <Link
                  to={`/coffee/${c.slug}`}
                  viewTransition
                  state={{ label: c.image, families: c.flavorFamilies }}
                  className="group flex flex-col gap-3"
                >
                  <span className="stage grid aspect-[5/6] place-items-center place-content-center rounded-lg" style={spillFor(c.flavorFamilies)}>
                    <img
                      src={c.image}
                      srcSet={labelSet(c.image)}
                      sizes="auto, (min-width: 768px) 25vw, 40vw"
                      alt=""
                      width={512}
                      height={512}
                      loading="lazy"
                      className="stage-label aspect-square w-[80%] object-contain"
                    />
                  </span>
                  <b className="text-[15px] font-semibold group-hover:underline md:font-heading md:text-xl">{c.name}</b>
                  <span className="text-xs text-ink-2 md:text-sm">{c.process}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {more.length > 0 && (
        <section className={`${wrap} flex flex-col gap-4 pt-18 md:gap-5 md:pt-[clamp(80px,9vw,144px)]`}>
          <h2 className="label">Keep reading</h2>
          <div className="grid border-b border-line md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:gap-7 md:border-0">
            {more.map((x) => (
              <ArticleCard
                key={x.slug}
                article={x}
                className="gap-1 border-t border-line py-4 md:gap-3 md:border-0 md:py-0"
                photoClassName="hidden md:flex md:aspect-[16/10]"
              />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

function Block({ block: b, coffee: c }: { block: ArticleBlock; coffee?: Coffee }) {
  if (b.type === 'h2')
    return (
      <h2 className="mt-4 text-2xl leading-[1.15] tracking-[-0.01em] md:mt-6 md:text-[30px] md:tracking-[-0.015em]">
        {b.text}
      </h2>
    )
  if (b.type === 'quote')
    return (
      <blockquote className="my-2 border-t-2 border-ink pt-4 font-heading text-2xl leading-[1.25] font-medium tracking-[-0.01em] md:my-4 md:pt-6 md:text-[34px] md:leading-[1.2] md:tracking-[-0.015em]">
        {b.text}
      </blockquote>
    )
  if (b.type === 'coffee')
    return c ? (
      <Link
        to={`/coffee/${c.slug}`}
        className="flex items-center gap-3 rounded-lg border border-line bg-paper p-2.5 transition-colors duration-160 ease-out hover:border-ink md:gap-4 md:p-3"
      >
        <img src={labelThumb(c.image)} alt="" className="size-13 flex-none rounded-lg object-cover md:size-16" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:gap-[3px]">
          <b className="text-[15px] font-semibold md:text-base">{c.name}</b>
          <span className="text-[13px] text-ink-2 md:text-sm">
            {c.process}, {c.region}
          </span>
        </span>
        <span aria-hidden className="md:pr-2">
          →
        </span>
      </Link>
    ) : null
  return <p className="text-[17px] leading-[1.7] text-ink/90 md:text-[19px] md:leading-[1.75]">{b.text}</p>
}
