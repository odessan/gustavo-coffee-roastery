const idr = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const formatIDR = (amount: number) => idr.format(amount)

export const salePrice = (price: number, discount: number) => Math.round((price * (100 - discount)) / 100)
