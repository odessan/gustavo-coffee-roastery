import { Link } from 'react-router'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { cn } from '@/lib/utils'
import type { Article } from '@/types'

export function ArticleCard({
  article: a,
  className,
  photoClassName = 'h-50 md:aspect-[4/3] md:h-auto',
}: {
  article: Article
  className?: string
  photoClassName?: string
}) {
  return (
    <Link to={`/journal/${a.slug}`} className={cn('group flex flex-col gap-3.5 md:gap-3', className)}>
      <PhotoPlaceholder className={photoClassName}>{a.photo ?? `[Photo: ${a.title}]`}</PhotoPlaceholder>
      <span className="label">
        {a.category.replace(/-/g, ' ')} · {a.readingMinutes} min
      </span>
      <span className="font-heading text-[19px] leading-[1.2] font-semibold group-hover:underline md:text-2xl md:leading-[1.15]">
        {a.title}
      </span>
    </Link>
  )
}
