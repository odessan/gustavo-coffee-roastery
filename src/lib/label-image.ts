const LABEL = /^(\/images\/coffees)\/([\w-]+\.webp)$/

export const labelThumb = (src: string) => src.replace(LABEL, '$1/240/$2')

export const labelMedium = (src: string) => src.replace(LABEL, '$1/560/$2')

export const labelSet = (src: string) => (LABEL.test(src) ? `${labelThumb(src)} 240w, ${labelMedium(src)} 560w, ${src} 800w` : undefined)
