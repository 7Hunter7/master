const formatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})

export function usePriceFormat() {
  const formatPrice = (value: number): string => {
    if (!Number.isFinite(value)) return '—'
    return formatter.format(value)
  }

  const parsePrice = (raw: string | number): number => {
    if (typeof raw === 'number') return raw
    const cleaned = raw.replace(/[^\d.,-]/g, '').replace(',', '.')
    const num = Number(cleaned)
    return Number.isFinite(num) ? num : 0
  }

  return { formatPrice, parsePrice }
}
