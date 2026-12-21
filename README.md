# ⚡ Electrical Estimator

Веб-приложение для электриков: расчёт стоимости материалов и монтажных работ
для квартир, домов и участков. Заменяет бумажные сметы.

## Возможности (MVP)

- 📋 **Проекты** — создание, удаление, список с суммами
- 🧮 **Смета** — добавление позиций из справочника (17 материалов),
  inline-редактирование количества и цен, автоматический пересчёт
- 💾 **Автосохранение** — данные хранятся в `localStorage`, переживают перезагрузку
- 📱 **Адаптивность** — работает на ПК, планшетах, смартфонах
- 🌗 **Тёмная тема** — через `data-theme="dark"` на `<html>`

## Стек

- **Vue 3** (Composition API, `<script setup>`)
- **TypeScript** (strict, `vue-tsc` без ошибок)
- **Pinia** (state management)
- **Vue Router** (SPA)
- **Vite** (сборка)
- **SCSS** + CSS-переменные (дизайн-токены)
- **Vitest** + **Playwright** (тесты, задел)

## Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run type-check # проверка типов
npm run build      # production-сборка
```

## Структура

```
src/
├── components/
│   ├── UI/              # дизайн-система (Universal*)
│   ├── estimate/        # таблица сметы, summary, модалка добавления
│   └── project/         # карточка проекта
├── composables/         # usePriceFormat, useEstimateCalculations
├── data/                # materialsCatalog (справочник)
├── router/              # маршруты + guard
├── stores/              # useProjectStore (Pinia + localStorage)
├── types/               # EstimateItem, Project, CatalogItem
└── views/               # ProjectsView, EstimateView
```

## Модель данных

```
Project (проект)
  └── EstimateItem[] (позиции сметы)
        ├── position, material, unit
        ├── quantity
        ├── unitPrice (цена материала)
        └── installPrice (цена монтажа)
```

Формулы (computed, не хранятся):

- `materialCost = quantity × unitPrice`
- `installCost = quantity × installPrice`
- `total = materialCost + installCost`

## Дорожная карта

- [x] MVP: калькулятор смет
- [ ] Экспорт в PDF / Excel
- [ ] Редактирование названия проекта
- [ ] JSON-бэкап (экспорт/импорт)
- [ ] Этап 2: планировщик (Room → Point → смета)
- [ ] Этап 3: мультиплатформенность (PWA, офлайн)
