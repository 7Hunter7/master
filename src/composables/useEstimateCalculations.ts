// Ключевые вычисления
import type { EstimateItem } from '@/types/estimate'

export function useEstimateCalculations() {
  const materialCost = (item: EstimateItem): number => item.quantity * item.unitPrice

  const installCost = (item: EstimateItem): number => item.quantity * item.installPrice

  const itemTotal = (item: EstimateItem): number => materialCost(item) + installCost(item)

  const totalMaterial = (items: EstimateItem[]): number =>
    items.reduce((sum, i) => sum + materialCost(i), 0)

  const totalInstall = (items: EstimateItem[]): number =>
    items.reduce((sum, i) => sum + installCost(i), 0)

  const grandTotal = (items: EstimateItem[]): number => totalMaterial(items) + totalInstall(items)

  return {
    materialCost,
    installCost,
    itemTotal,
    totalMaterial,
    totalInstall,
    grandTotal,
  }
}
