// Справочник материалов
export interface CatalogItem {
  id: string
  position: string
  material: string
  unit: 'м' | 'шт' | 'уп'
  unitPrice: number
  installPrice: number
}

export const materialsCatalog: CatalogItem[] = [
  {
    id: 'cable-3x2.5',
    position: 'Провод 3*2,5 мм² (на розетки)',
    material: 'ВВГ-Пнг(А)-LS 3х2,5 ок(N, PE)-0,66 ГОСТ (100м) кабель TDM',
    unit: 'м',
    unitPrice: 115,
    installPrice: 100,
  },
  {
    id: 'cable-2x1.5',
    position: 'Провод 3*1,5 мм² (на освещение)',
    material: 'ВВГ-Пнг(А)-LS 3х1,5 ок(N)-0,66 ГОСТ (100м) кабель TDM',
    unit: 'м',
    unitPrice: 50,
    installPrice: 100,
  },
  {
    id: 'cable-channel',
    position: 'Каб.канал (белый) 10*15 мм',
    material: 'Кабель-канал белый 2-й замок в п/э 15х10 (234м/уп) Промрукав',
    unit: 'м',
    unitPrice: 28,
    installPrice: 0,
  },
  // ... остальные позиции из Excel
]
