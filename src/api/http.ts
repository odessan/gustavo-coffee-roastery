const OFFLINE = "Can't reach the store server. Check your connection, then try again."

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const inflight = new Map<string, Promise<unknown>>()

export function http<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (method !== 'GET') return request(path, method, body)
  const pending = inflight.get(path) ?? request(path).finally(() => inflight.delete(path))
  inflight.set(path, pending)
  return pending as Promise<T>
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => undefined)
  const data = res?.status === 204 ? undefined : await res?.json().catch(() => undefined)
  if (!res?.ok) throw new ApiError(data?.error ?? OFFLINE, res?.status ?? 0)
  return data as T
}

let down = false
const listeners = new Set<() => void>()

export const serverStatus = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  isDown: () => down,
}

export function markServerDown() {
  if (down) return
  down = true
  for (const listener of listeners) listener()
}
