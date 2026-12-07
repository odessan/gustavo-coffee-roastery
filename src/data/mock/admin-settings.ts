import { EMAIL, WHATSAPP_NUMBER } from '@/lib/contact'
import type { StoreSettings } from '@/types'

export const defaultSettings: StoreSettings = {
  name: 'Gustavo Coffee Roastery',
  email: EMAIL,
  whatsapp: WHATSAPP_NUMBER,
  days: 'Monday to Saturday',
  address: 'Jl. Centil Manis No. 182, Wijaya Kusuma, Grogol Petamburan, 11460',
  city: 'Jakarta Barat',
  rates: 'live',
  zones: [],
  cutoff: '15:00',
  shipOffFrom: 300000,
  shipOff: 15000,
  discount: 8,
  methods: ['qris', 'ewallet', 'va'],
  notifyEmail: '',
  notices: { low: true, sold: true, paid: true, sheet: false },
}
