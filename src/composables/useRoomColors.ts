/**
 * Палитра цветов для комнат.
 * Используется для визуального различия комнат на холсте.
 * Цвета — приглушённые (не яркие), чтобы не отвлекать от точек.
 */
export const ROOM_COLOR_PALETTE: string[] = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#84cc16', // lime
  '#f97316', // orange
  '#14b8a6', // teal
]

/**
 * Возвращает цвет для комнаты по индексу (циклически).
 */
export function getRoomColorByIndex(index: number): string {
  return ROOM_COLOR_PALETTE[index % ROOM_COLOR_PALETTE.length]!
}

/**
 * Преобразует hex в rgba с прозрачностью.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
