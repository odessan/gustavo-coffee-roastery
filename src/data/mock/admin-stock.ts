import type { Size } from '@/types'

export const sampleStock: Record<string, [number, number, number, number]> = {
  'sweet-iced-tea': [12, 20, 7, 3],
  'ethiopia-aricha-adorsi': [2, 5, 1, 0],
  'blackcurrant-candy': [0, 0, 0, 0],
  'abdul-aziz-thohari': [6, 13, 5, 2],
  'peach-jelly': [9, 14, 6, 2],
  'aceh-kenawat-natural': [1, 3, 1, 0],
  'strawberry-yoghurt': [5, 9, 3, 1],
}

export const sampleStockMoves: { at: string; slug: string; size: Size; delta: number; reason: string }[] = [
  { at: '09:15', slug: 'sweet-iced-tea', size: '200g', delta: 12, reason: 'Roast batch packed by Store admin' },
  { at: '08:30', slug: 'blackcurrant-candy', size: '200g', delta: -1, reason: 'Count correction by Store admin' },
]
