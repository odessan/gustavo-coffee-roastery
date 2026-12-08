export function OriginMap() {
  return (
    <img
      src="/images/indonesia-map.webp"
      srcSet="/images/indonesia-map-800.webp 800w, /images/indonesia-map.webp 2009w"
      sizes="(min-width: 768px) min(860px, 60vw), 100vw"
      alt=""
      width={2009}
      height={783}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full select-none"
    />
  )
}
