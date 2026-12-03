import type { Payment } from '@/api'

type Snap = { pay: (token: string, on: { onSuccess: () => void; onPending: () => void; onError: () => void; onClose: () => void }) => void }

declare global {
  interface Window {
    snap?: Snap
  }
}

export type SnapResult = 'paid' | 'pending' | 'failed' | 'closed'

let loading: Promise<Snap> | undefined

function load(p: Payment) {
  loading ??= new Promise<Snap>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = p.script
    script.dataset.clientKey = p.clientKey
    script.onload = () => (window.snap ? resolve(window.snap) : reject(new Error('The payment window didn’t load.')))
    script.onerror = () => {
      script.remove()
      loading = undefined
      reject(new Error('The payment window didn’t load. Check your connection and try again.'))
    }
    document.head.append(script)
  })
  return loading
}

export async function openSnap(p: Payment): Promise<SnapResult> {
  const snap = await load(p)
  return new Promise((resolve) =>
    snap.pay(p.token, {
      onSuccess: () => resolve('paid'),
      onPending: () => resolve('pending'),
      onError: () => resolve('failed'),
      onClose: () => resolve('closed'),
    }),
  )
}
