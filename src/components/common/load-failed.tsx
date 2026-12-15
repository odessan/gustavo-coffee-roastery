import { Button } from '@/components/ui/button'

export function LoadFailed({ what }: { what: string }) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-line pt-8 md:pt-12">
      <h2 className="text-[26px] leading-tight tracking-[-0.02em] md:text-[34px]">We couldn’t load {what}</h2>
      <p className="max-w-[44ch] text-[15px] leading-relaxed text-ink-2">Check your connection, then try again. Your cart is safe.</p>
      <Button className="mt-2 h-12 px-5 text-[15px]" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  )
}
