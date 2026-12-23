<template>
  <div class="planner-canvas">
    <div class="planner-canvas__toolbar">
      <UniversalButton
        variant="secondary"
        size="sm"
        minimal
        rounded
        left-icon="/icons/zoom-out.svg"
        aria-label="Уменьшить"
        @click="zoomOut"
      />
      <span class="planner-canvas__zoom">{{ Math.round(zoom * 100) }}%</span>
      <UniversalButton
        variant="secondary"
        size="sm"
        minimal
        rounded
        left-icon="/icons/zoom-in.svg"
        aria-label="Увеличить"
        @click="zoomIn"
      />
      <UniversalButton
        variant="secondary"
        size="sm"
        minimal
        rounded
        left-icon="/icons/refresh.svg"
        aria-label="Сбросить вид"
        @click="resetView"
      />
    </div>

    <svg
      ref="svgEl"
      class="planner-canvas__svg"
      :viewBox="viewBox"
      preserveAspectRatio="xMidYMid meet"
      @pointerdown="onCanvasPointerDown"
      @pointermove="onCanvasPointerMove"
      @pointerup="onCanvasPointerUp"
      @pointerleave="onCanvasPointerUp"
      @wheel.prevent="onWheel"
    >
      <defs>
        <pattern
          id="grid-small"
          :width="GRID_STEP"
          :height="GRID_STEP"
          patternUnits="userSpaceOnUse"
        >
          <path
            :d="`M ${GRID_STEP} 0 L 0 0 0 ${GRID_STEP}`"
            fill="none"
            stroke="var(--colorBorderDefault)"
            stroke-width="0.5"
            vector-effect="non-scaling-stroke"
          />
        </pattern>
        <pattern
          id="grid-large"
          :width="GRID_STEP * 5"
          :height="GRID_STEP * 5"
          patternUnits="userSpaceOnUse"
        >
          <rect :width="GRID_STEP * 5" :height="GRID_STEP * 5" fill="url(#grid-small)" />
          <path
            :d="`M ${GRID_STEP * 5} 0 L 0 0 0 ${GRID_STEP * 5}`"
            fill="none"
            stroke="var(--colorBorderDefault)"
            stroke-width="1"
            vector-effect="non-scaling-stroke"
          />
        </pattern>
      </defs>

      <rect
        x="0"
        y="0"
        :width="CANVAS_WIDTH"
        :height="CANVAS_HEIGHT"
        fill="url(#grid-large)"
        class="planner-canvas__bg"
      />

      <PointMarker
        v-for="point in placedPoints"
        :key="point.id"
        :point="point"
        :x="point.x ?? 0"
        :y="point.y ?? 0"
        :dragging="draggingId === point.id"
        :selected="selectedId === point.id"
        @pointer-down="(e) => onPointPointerDown(point, e)"
        @dblclick="$emit('edit-point', point)"
      />
    </svg>

    <div v-if="placedPoints.length === 0" class="planner-canvas__hint">
      Точек с координатами пока нет. Разместите точки из списка слева (или нажмите «Разместить
      все»).
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import PointMarker from '@/components/planner/PointMarker.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import type { Point } from '@/types/estimate'

/**
 * SVG-холст для планировщика.
 * - Сетка 50 см (1 клетка), крупная — 250 см (5 клеток).
 * - Координаты в сантиметрах, от левого верхнего угла.
 * - Drag-and-drop через pointer events.
 * - Zoom колёсиком / кнопками (меняет viewBox).
 */

const props = defineProps<{
  /** Все точки проекта (с координатами и без) */
  points: Point[]
}>()

const emit = defineEmits<{
  (e: 'move-point', pointId: string, x: number, y: number): void
  (e: 'edit-point', point: Point): void
  (e: 'select-point', pointId: string | null): void
}>()

/* ---------- Константы ---------- */
/** 1 клетка = 50 см */
const GRID_STEP = 50

/** Размер холста в см: 12 м × 8 м */
const CANVAS_WIDTH = 1200
const CANVAS_HEIGHT = 800

/* ---------- Состояние ---------- */

const svgEl = ref<SVGSVGElement | null>(null)

/** Zoom: 1 = весь холст влезает */
const zoom = ref<number>(1)

/** Панорама: смещение viewBox (в см) */
const panX = ref<number>(0)
const panY = ref<number>(0)

/** Drag точки */
const draggingId = ref<string | null>(null)
const dragOffset = ref<{ dx: number; dy: number }>({ dx: 0, dy: 0 })

/** Выбранная точка */
const selectedId = ref<string | null>(null)

/** Drag фона (панорама) */
const isPanning = ref(false)
const panStart = ref<{ x: number; y: number; panX: number; panY: number }>({
  x: 0,
  y: 0,
  panX: 0,
  panY: 0,
})

/* ---------- Computed ---------- */
/** Точки с координатами */
const placedPoints = computed<Point[]>(() =>
  props.points.filter((p) => p.x !== undefined && p.y !== undefined),
)

/** viewBox с учётом zoom и панорамы */
const viewBox = computed<string>(() => {
  const w = CANVAS_WIDTH / zoom.value
  const h = CANVAS_HEIGHT / zoom.value
  const x = panX.value
  const y = panY.value
  return `${x} ${y} ${w} ${h}`
})

/* ---------- Zoom ---------- */
function zoomIn(): void {
  const next = Math.min(4, zoom.value * 1.25)
  zoomTo(next)
}

function zoomOut(): void {
  const next = Math.max(0.25, zoom.value / 1.25)
  zoomTo(next)
}

function zoomTo(nextZoom: number): void {
  // Центрируем: zoom меняется, но центр viewBox остаётся
  const oldW = CANVAS_WIDTH / zoom.value
  const oldH = CANVAS_HEIGHT / zoom.value
  const centerX = panX.value + oldW / 2
  const centerY = panY.value + oldH / 2

  zoom.value = nextZoom
  const newW = CANVAS_WIDTH / nextZoom
  const newH = CANVAS_HEIGHT / nextZoom
  panX.value = centerX - newW / 2
  panY.value = centerY - newH / 2

  clampPan()
}

function resetView(): void {
  zoom.value = 1
  panX.value = 0
  panY.value = 0
}

function onWheel(event: WheelEvent): void {
  const delta = event.deltaY > 0 ? -0.1 : 0.1
  zoomTo(Math.max(0.25, Math.min(4, zoom.value + delta)))
}

function clampPan(): void {
  const w = CANVAS_WIDTH / zoom.value
  const h = CANVAS_HEIGHT / zoom.value
  panX.value = Math.max(0, Math.min(CANVAS_WIDTH - w, panX.value))
  panY.value = Math.max(0, Math.min(CANVAS_HEIGHT - h, panY.value))
}

/* ---------- Координаты: экран → SVG (см) ---------- */
/**
 * Преобразует координаты указателя в координаты SVG (см).
 * Учитывает viewBox (zoom + pan) и preserveAspectRatio.
 */
function clientToSvg(clientX: number, clientY: number): { x: number; y: number } | null {
  const svg = svgEl.value
  if (!svg) return null

  const rect = svg.getBoundingClientRect()
  const vb = svg.viewBox.baseVal

  // preserveAspectRatio: xMidYMid meet — масштаб по меньшей стороне
  const scale = Math.min(rect.width / vb.width, rect.height / vb.height)
  const offsetX = (rect.width - vb.width * scale) / 2
  const offsetY = (rect.height - vb.height * scale) / 2

  const x = (clientX - rect.left - offsetX) / scale + vb.x
  const y = (clientY - rect.top - offsetY) / scale + vb.y

  return { x, y }
}

/* ---------- Pointer events ---------- */
function onPointPointerDown(point: Point, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()

  const pt = clientToSvg(event.clientX, event.clientY)
  if (!pt) return

  draggingId.value = point.id
  dragOffset.value = {
    dx: pt.x - (point.x ?? 0),
    dy: pt.y - (point.y ?? 0),
  }

  selectedId.value = point.id
  emit('select-point', point.id)

  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

function onCanvasPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  // Клик по фону — снимаем выделение и начинаем панораму
  selectedId.value = null
  emit('select-point', null)

  isPanning.value = true
  panStart.value = {
    x: event.clientX,
    y: event.clientY,
    panX: panX.value,
    panY: panY.value,
  }
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

function onCanvasPointerMove(event: PointerEvent): void {
  // Drag точки
  if (draggingId.value) {
    const pt = clientToSvg(event.clientX, event.clientY)
    if (!pt) return

    const x = Math.round((pt.x - dragOffset.value.dx) / 5) * 5
    const y = Math.round((pt.y - dragOffset.value.dy) / 5) * 5

    emit('move-point', draggingId.value, x, y)
    return
  }

  // Панорама фона
  if (isPanning.value) {
    const svg = svgEl.value
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const vb = svg.viewBox.baseVal
    const scale = Math.min(rect.width / vb.width, rect.height / vb.height)

    const dx = (event.clientX - panStart.value.x) / scale
    const dy = (event.clientY - panStart.value.y) / scale

    panX.value = panStart.value.panX - dx
    panY.value = panStart.value.panY - dy
    clampPan()
  }
}

function onCanvasPointerUp(): void {
  if (draggingId.value) {
    draggingId.value = null
    dragOffset.value = { dx: 0, dy: 0 }
  }
  if (isPanning.value) {
    isPanning.value = false
  }
}
</script>

<style lang="scss" scoped>
.planner-canvas {
  position: relative;
  width: 100%;
  height: 600px;
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  background: var(--colorBackgroundPrimary);
  overflow: hidden;
  &__svg {
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
    touch-action: none; /* отключаем нативный скролл на touch */
  }
  &__bg {
    cursor: grab;
  }
  &__toolbar {
    position: absolute;
    top: var(--spacing-s);
    right: var(--spacing-s);
    display: flex;
    align-items: center;
    gap: var(--spacing-xxs);
    background: var(--colorBackgroundPrimary);
    border: var(--borderDefault);
    border-radius: var(--borderRadiusSmall);
    padding: var(--spacing-xxs);
    box-shadow: var(--boxShadow);
    z-index: 10;
  }
  &__zoom {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextSecondary);
    min-width: 44px;
    text-align: center;
  }
  &__hint {
    position: absolute;
    bottom: var(--spacing-m);
    left: 50%;
    transform: translateX(-50%);
    padding: var(--spacing-xs) var(--spacing-m);
    background: var(--colorBackgroundSecondary);
    border: var(--borderDefault);
    border-radius: var(--borderRadiusSmall);
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
    pointer-events: none;
  }
}
</style>
