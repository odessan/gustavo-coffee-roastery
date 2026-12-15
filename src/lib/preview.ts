export const PREVIEW = import.meta.env.DEV || import.meta.env.VITE_SHOW_PLACEHOLDERS === 'true'

const strip = (text: string) =>
  text
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/([.,])(\s*\.)+/g, '.')
    .replace(/^[\s.,;:]+|[\s,;:]+$/g, '')
    .trim()

export const shown = (text: string) => (PREVIEW ? text : strip(text))
