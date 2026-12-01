import { EMAIL, WHATSAPP_NUMBER } from '@/lib/contact'
import type { StoreSettings } from '@/types'

export const defaultSettings: StoreSettings = {
  name: 'Gustavo Coffee Roastery',
  email: EMAIL,
  whatsapp: WHATSAPP_NUMBER,
  days: 'Monday to Saturday',
  address: '',
  city: '',
  priceFormat: 'dot',
  rates: 'live',
  zones: [{ id: 'zone-1', name: '', days: '' }],
  cutoff: '',
  methods: [],
  notifyEmail: '',
  notices: { low: true, sold: true, paid: true, sheet: false },
}
