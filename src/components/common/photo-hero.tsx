import type { ReactNode } from 'react'

export function PhotoHero({
  image,
  kicker,
  title,
  text,
  children,
}: {
  image: { src: string; alt: string; srcSet?: string }
  kicker?: string
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <section className="relative flex min-h-[500px] flex-col overflow-hidden text-ink md:h-auto md:min-h-[clamp(620px,88vh,860px)]">
      <div className="grain absolute inset-0 bg-deep">
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes="max(100vw, 157vh)"
          alt={image.alt}
          width={1024}
          height={577}
          fetchPriority="high"
          className="photo size-full object-cover"
        />
      </div>
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-deep/70 via-deep/45 to-deep/60" />
      <div aria-hidden className="absolute inset-0 bg-radial from-deep/55 from-20% to-deep/0 to-70%" />
      <div
        aria-hidden
        className="light-up absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,var(--light-lamp),transparent_70%),radial-gradient(ellipse_55%_40%_at_50%_30%,var(--light-pool),transparent_72%)]"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-30 bg-linear-to-b from-stone/0 to-stone md:h-40" />

      <div className="relative flex flex-1 flex-col items-center gap-[18px] px-6 pt-22 pb-12 text-center md:mx-auto md:max-w-[1360px] md:justify-center md:gap-[26px] md:px-14 md:pt-[124px] md:pb-[180px]">
        {kicker && <span className="label text-ink">{kicker}</span>}
        <h1 className="max-w-[960px] text-[44px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(46px,6.6vw,96px)] md:leading-[0.98] md:tracking-[-0.035em]">
          {title}
        </h1>
        <p className="max-w-[320px] leading-[1.65] md:max-w-[560px] md:text-[19px]">{text}</p>
        <div className="flex w-full flex-col items-center gap-4 pt-2.5">{children}</div>
      </div>
    </section>
  )
}

export const heroPill =
  'flex h-15 w-full max-w-[330px] items-center justify-between gap-4 rounded-full border border-ink/60 bg-ink/15 py-0 pr-2 pl-7 font-heading text-xl font-semibold tracking-[-0.01em] backdrop-blur-md transition-colors duration-160 ease-out hover:bg-ink/25 md:h-16 md:max-w-[380px] md:text-[22px]'
export const heroPillIcon = 'flex size-11 items-center justify-center rounded-full bg-crema text-stone md:size-12'
