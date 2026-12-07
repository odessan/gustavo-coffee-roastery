import type { StoreContact } from '@/types'

export const CONTACT: StoreContact = {
  name: 'Gustavo Coffee Roastery',
  email: 'gustavoroastery@gmail.com',
  whatsapp: '+62 877 7748 4358',
  days: 'Monday to Saturday',
}

export const waUrl = (number: string) => `https://wa.me/${number.replace(/\D/g, '').replace(/^0/, '62')}`
