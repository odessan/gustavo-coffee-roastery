import { shown } from '@/lib/preview'

export function Ph({ text }: { text: string }) {
  return shown(text).split(/(\[[^\]]+\])/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="text-ash">
        {part}
      </span>
    ) : (
      part
    ),
  )
}
