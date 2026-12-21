// Ключевые вычисления
import type { EstimateItem, EstimateTotals } from '@/types/estimate'

export function useEstimateCalculations() {
  const materialCost = (item: EstimateItem): number => item.quantity * item.unitPrice

  const installCost = (item: EstimateItem): number => item.quantity * item.installPrice

  const itemTotal = (item: EstimateItem): number => materialCost(item) + installCost(item)

  const totals = (items: EstimateItem[]): EstimateTotals => {
    let material = 0
    let install = 0
    for (const item of items) {
      material += materialCost(item)
      install += installCost(item)
    }
    return { material, install, grand: material + install }
  }

  return { materialCost, installCost, itemTotal, totals }
}
