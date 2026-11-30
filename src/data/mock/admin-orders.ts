import type { Grind } from '@/types'

export interface SampleAdminOrder {
  id: string
  customer: { name: string; city: string; orderNumber: number }
  at: string
  steps: number[]
  lines: [slug: string, grind: Grind, qty: number][]
}

export const sampleAdminOrders: SampleAdminOrder[] = [
  { id: 'GCR-0164', customer: { name: 'Rani', city: 'Jakarta Selatan', orderNumber: 1 }, at: '09:42', steps: [0], lines: [['peach-jelly', 'whole-bean', 1], ['abdul-aziz-thohari', 'whole-bean', 1]] },
  { id: 'GCR-0163', customer: { name: 'Ayu', city: 'Bandung', orderNumber: 3 }, at: '08:05', steps: [0], lines: [['sweet-iced-tea', 'medium', 2], ['strawberry-yoghurt', 'fine', 1]] },
  { id: 'GCR-0162', customer: { name: 'Bayu', city: 'Surabaya', orderNumber: 1 }, at: '21:30', steps: [1], lines: [['ethiopia-aricha-adorsi', 'whole-bean', 1], ['aceh-kenawat-natural', 'whole-bean', 1]] },
  { id: 'GCR-0161', customer: { name: 'Dimas', city: 'Yogyakarta', orderNumber: 2 }, at: '10:12', steps: [1, 1, 1], lines: [['blackcurrant-candy', 'whole-bean', 2]] },
  { id: 'GCR-0160', customer: { name: 'Sari', city: 'Denpasar', orderNumber: 5 }, at: '11:20', steps: [2, 2], lines: [['peach-jelly', 'medium', 1]] },
  { id: 'GCR-0159', customer: { name: 'Putri', city: 'Jakarta Barat', orderNumber: 1 }, at: '09:15', steps: [2, 2], lines: [['abdul-aziz-thohari', 'whole-bean', 1], ['sweet-iced-tea', 'whole-bean', 1]] },
  { id: 'GCR-0158', customer: { name: 'Andre', city: 'Malang', orderNumber: 2 }, at: '16:40', steps: [3, 2, 2], lines: [['strawberry-yoghurt', 'fine', 1]] },
  { id: 'GCR-0157', customer: { name: 'Wulan', city: 'Medan', orderNumber: 4 }, at: '13:05', steps: [4, 3, 3, 1], lines: [['aceh-kenawat-natural', 'coarse', 2]] },
  { id: 'GCR-0156', customer: { name: 'Hendra', city: 'Jakarta Pusat', orderNumber: 1 }, at: '19:50', steps: [5, 4, 4, 3], lines: [['blackcurrant-candy', 'whole-bean', 1], ['peach-jelly', 'whole-bean', 1]] },
  { id: 'GCR-0155', customer: { name: 'Nadia', city: 'Bandung', orderNumber: 3 }, at: '08:30', steps: [6, 5, 5, 4], lines: [['sweet-iced-tea', 'medium', 1]] },
]
