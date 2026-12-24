<template>
  <div class="planner-canvas">
    <div class="planner-canvas__toolbar">
      <UniversalButton
        variant="secondary"
        size="sm"
        :active="tool === 'select'"
        left-icon="/icons/filter-search.svg"
        @click="setTool('select')"
      >
        Выбор
      </UniversalButton>
      <UniversalButton
        variant="secondary"
        size="sm"
        :active="tool === 'draw-room'"
        left-icon="/icons/grid.svg"
        @click="setTool('draw-room')"
      >
        Комната
      </UniversalButton>

      <span class="planner-canvas__divider" />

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
      :class="{ 'is-drawing': tool === 'draw-room' }"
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

      <RoomRect
        v-for="room in placedRooms"
        :key="room.id"
        :x="room.x ?? 0"
        :y="room.y ?? 0"
        :width="room.width ?? 0"
        :height="room.height ?? 0"
        :name="room.name"
        :color="room.color ?? defaultRoomColor(room)"
        :selected="selectedRoomId === room.id"
        :drawing="false"
        :show-handles="selectedRoomId === room.id"
        @pointer-down="(e) => onRoomPointerDown(room, e)"
        @dblclick="$emit('edit-room', room)"
        @handle-pointer-down="(handleId, e) => onRoomHandlePointerDown(room, handleId, e)"
      />

      <rect
        v-if="drawingRect"
        :x="drawingRect.x"
        :y="drawingRect.y"
        :width="drawingRect.width"
        :height="drawingRect.height"
        class="planner-canvas__preview"
        vector-effect="non-scaling-stroke"
      />

      <PointMarker
        v-for="point in placedPoints"
        :key="point.id"
        :point="point"
        :x="point.x ?? 0"
        :y="point.y ?? 0"
        :dragging="draggingId === point.id"
        :selected="selectedPointId === point.id"
        @pointer-down="(e) => onPointPointerDown(point, e)"
        @dblclick="$emit('edit-point', point)"
      />
    </svg>

    <div v-if="tool === 'draw-room'" class="planner-canvas__tool-hint">
      Зажмите левую кнопку мыши и проведите прямоугольник — это будет комната
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import PointMarker from '@/components/planner/PointMarker.vue'
import RoomRect from '@/components/planner/RoomRect.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import { getRoomColorByIndex } from '@/composables/useRoomColors'
import type { Point, Room } from '@/types/estimate'

/**
 * SVG-холст для планировщика.
 * - Сетка 50 см (1 клетка), крупная — 250 см (5 клеток).
 * - Комнаты (прямоугольники)
 * - Координаты в сантиметрах, от левого верхнего угла.
 * - Drag-and-drop через pointer events.
 * - Zoom колёсиком / кнопками (меняет viewBox).
 */

const props = defineProps<{
  /** Все точки проекта (с координатами и без) */
  points: Point[]
  rooms: Room[]
}>()

const emit = defineEmits<{
  (e: 'move-point', pointId: string, x: number, y: number): void
  (e: 'edit-point', point: Point): void
  (e: 'edit-room', room: Room): void
  (e: 'select-point', pointId: string | null): void
  (e: 'select-room', roomId: string | null): void
  (e: 'draw-room', rect: { x: number; y: number; width: number; height: number }): void
  (e: 'move-room', roomId: string, x: number, y: number): void
  (
    e: 'resize-room',
    roomId: string,
    rect: { x: number; y: number; width: number; height: number },
  ): void
}>()

/* ---------- Константы ---------- */
/** 1 клетка = 50 см */
const GRID_STEP = 50

/** Размер холста в см: 12 м × 8 м */
const CANVAS_WIDTH = 1200
const CANVAS_HEIGHT = 800

/* ---------- Состояние ---------- */

const svgEl = ref<SVGSVGElement | null>(null)

type Tool = 'select' | 'draw-room'
const tool = ref<Tool>('select')
/** Zoom: 1 = весь холст влезает */
const zoom = ref<number>(1)

/** Панорама: смещение viewBox (в см) */
const panX = ref<number>(0)
const panY = ref<number>(0)

/** Drag точки */
const draggingId = ref<string | null>(null)
const dragOffset = ref<{ dx: number; dy: number }>({ dx: 0, dy: 0 })

// Drag комнаты
const draggingRoomId = ref<string | null>(null)
const roomDragOffset = ref<{ dx: number; dy: number }>({ dx: 0, dy: 0 })

// Ресайз комнаты (за ручку)
const resizingRoomId = ref<string | null>(null)
const resizeHandle = ref<string | null>(null)
const resizeOriginal = ref<{ x: number; y: number; width: number; height: number } | null>(null)

// Рисование комнаты
const isDrawing = ref(false)
const drawStart = ref<{ x: number; y: number } | null>(null)
const drawCurrent = ref<{ x: number; y: number } | null>(null)

// Панорама
const isPanning = ref(false)
const panStart = ref<{ x: number; y: number; panX: number; panY: number }>({
  x: 0,
  y: 0,
  panX: 0,
  panY: 0,
})

// Выбор
const selectedPointId = ref<string | null>(null)
const selectedRoomId = ref<string | null>(null)

/* ---------- Computed ---------- */
/** Точки с координатами */
const placedPoints = computed<Point[]>(() =>
  props.points.filter((p) => p.x !== undefined && p.y !== undefined),
)

const placedRooms = computed<Room[]>(() =>
  props.rooms.filter(
    (r) =>
      r.x !== undefined && r.y !== undefined && r.width !== undefined && r.height !== undefined,
  ),
)

/** viewBox с учётом zoom и панорамы */
const viewBox = computed<string>(() => {
  const w = CANVAS_WIDTH / zoom.value
  const h = CANVAS_HEIGHT / zoom.value
  return `${panX.value} ${panY.value} ${w} ${h}`
})

/** Превью рисования — нормализованный прямоугольник */
const drawingRect = computed<{ x: number; y: number; width: number; height: number } | null>(() => {
  if (!isDrawing.value || !drawStart.value || !drawCurrent.value) return null
  const x = Math.min(drawStart.value.x, drawCurrent.value.x)
  const y = Math.min(drawStart.value.y, drawCurrent.value.y)
  const width = Math.abs(drawCurrent.value.x - drawStart.value.x)
  const height = Math.abs(drawCurrent.value.y - drawStart.value.y)
  return { x, y, width, height }
})

/** Цвет по умолчанию для комнаты (если не задан) — по индексу */
function defaultRoomColor(room: Room): string {
  const idx = props.rooms.findIndex((r) => r.id === room.id)
  return getRoomColorByIndex(idx >= 0 ? idx : 0)
}

/* ---------- Zoom / pan ---------- */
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

/* ---------- Инструменты ---------- */
function setTool(next: Tool): void {
  tool.value = next
  if (next === 'draw-room') {
    selectedPointId.value = null
    selectedRoomId.value = null
  }
}

/* ---------- Pointer: точка ---------- */
function onPointPointerDown(point: Point, event: PointerEvent): void {
  if (event.button !== 0) return
  if (tool.value === 'draw-room') return // в режиме рисования — пропускаем

  event.preventDefault()

  const pt = clientToSvg(event.clientX, event.clientY)
  if (!pt) return

  draggingId.value = point.id
  dragOffset.value = {
    dx: pt.x - (point.x ?? 0),
    dy: pt.y - (point.y ?? 0),
  }

  selectedPointId.value = point.id
  selectedRoomId.value = null
  emit('select-point', point.id)
  emit('select-room', null)
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

/* ---------- Pointer: комната ---------- */
function onRoomPointerDown(room: Room, event: PointerEvent): void {
  if (event.button !== 0) return
  if (tool.value === 'draw-room') return

  event.preventDefault()
  const pt = clientToSvg(event.clientX, event.clientY)
  if (!pt) return

  draggingRoomId.value = room.id
  roomDragOffset.value = { dx: pt.x - (room.x ?? 0), dy: pt.y - (room.y ?? 0) }
  selectedRoomId.value = room.id
  selectedPointId.value = null
  emit('select-room', room.id)
  emit('select-point', null)
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

function onRoomHandlePointerDown(room: Room, handleId: string, event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()

  resizingRoomId.value = room.id
  resizeHandle.value = handleId
  resizeOriginal.value = {
    x: room.x ?? 0,
    y: room.y ?? 0,
    width: room.width ?? 0,
    height: room.height ?? 0,
  }
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

/* ---------- Pointer: фон ---------- */
function onCanvasPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  if (tool.value === 'draw-room') {
    // Начинаем рисование
    const pt = clientToSvg(event.clientX, event.clientY)
    if (!pt) return
    isDrawing.value = true
    drawStart.value = { x: pt.x, y: pt.y }
    drawCurrent.value = { x: pt.x, y: pt.y }
    ;(event.target as Element).setPointerCapture?.(event.pointerId)
    return
  }
  // Select: снимаем выделение и начинаем панораму
  selectedPointId.value = null
  selectedRoomId.value = null
  emit('select-point', null)
  emit('select-room', null)

  isPanning.value = true
  panStart.value = {
    x: event.clientX,
    y: event.clientY,
    panX: panX.value,
    panY: panY.value,
  }
  ;(event.target as Element).setPointerCapture?.(event.pointerId)
}

/* ---------- Pointer: движение ---------- */
function onCanvasPointerMove(event: PointerEvent): void {
  // 1. Рисование комнаты
  if (isDrawing.value) {
    const pt = clientToSvg(event.clientX, event.clientY)
    if (pt) drawCurrent.value = { x: pt.x, y: pt.y }
    return
  }
  // 2. Drag точки
  if (draggingId.value) {
    const pt = clientToSvg(event.clientX, event.clientY)
    if (!pt) return

    const x = Math.round((pt.x - dragOffset.value.dx) / 5) * 5
    const y = Math.round((pt.y - dragOffset.value.dy) / 5) * 5

    emit('move-point', draggingId.value, x, y)
    return
  }

  // 3. Drag комнаты
  if (draggingRoomId.value) {
    const pt = clientToSvg(event.clientX, event.clientY)
    if (!pt) return
    const room = props.rooms.find((r) => r.id === draggingRoomId.value)
    if (!room) return
    const x = Math.round((pt.x - roomDragOffset.value.dx) / 5) * 5
    const y = Math.round((pt.y - roomDragOffset.value.dy) / 5) * 5
    emit('move-room', draggingRoomId.value, x, y)
    return
  }

  // 4. Ресайз комнаты
  if (resizingRoomId.value && resizeOriginal.value && resizeHandle.value) {
    const pt = clientToSvg(event.clientX, event.clientY)
    if (!pt) return
    const orig = resizeOriginal.value
    let { x, y, width, height } = orig

    // Для простоты — только 4 угла (nw, ne, se, sw).
    // Для остальных ручек — не ресайзим (просто игнорируем).
    switch (resizeHandle.value) {
      case 'nw':
        x = Math.round(pt.x / 5) * 5
        y = Math.round(pt.y / 5) * 5
        width = orig.x + orig.width - x
        height = orig.y + orig.height - y
        break
      case 'ne':
        y = Math.round(pt.y / 5) * 5
        width = Math.round((pt.x - orig.x) / 5) * 5
        height = orig.y + orig.height - y
        break
      case 'se':
        width = Math.round((pt.x - orig.x) / 5) * 5
        height = Math.round((pt.y - orig.y) / 5) * 5
        break
      case 'sw':
        x = Math.round(pt.x / 5) * 5
        width = orig.x + orig.width - x
        height = Math.round((pt.y - orig.y) / 5) * 5
        break
      default:
        return
    }
    // Минимальный размер — 50 см
    if (width < 50 || height < 50) return

    emit('resize-room', resizingRoomId.value, { x, y, width, height })
    return
  }

  // 5. Панорама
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

/* ---------- Pointer: отпускание ---------- */
function onCanvasPointerUp(): void {
  // 1. Завершение рисования
  if (isDrawing.value) {
    isDrawing.value = false
    if (drawStart.value && drawCurrent.value) {
      const x = Math.round(Math.min(drawStart.value.x, drawCurrent.value.x) / 5) * 5
      const y = Math.round(Math.min(drawStart.value.y, drawCurrent.value.y) / 5) * 5
      const width = Math.round(Math.abs(drawCurrent.value.x - drawStart.value.x) / 5) * 5
      const height = Math.round(Math.abs(drawCurrent.value.y - drawStart.value.y) / 5) * 5
      if (width >= 50 && height >= 50) {
        emit('draw-room', { x, y, width, height })
      }
    }
    drawStart.value = null
    drawCurrent.value = null
    // Остаёмся в режиме рисования — можно нарисовать ещё комнату
    return
  }
  // 2. Сброс drag
  if (draggingId.value) {
    draggingId.value = null
    dragOffset.value = { dx: 0, dy: 0 }
  }
  if (draggingRoomId.value) {
    draggingRoomId.value = null
    roomDragOffset.value = { dx: 0, dy: 0 }
  }
  if (resizingRoomId.value) {
    resizingRoomId.value = null
    resizeHandle.value = null
    resizeOriginal.value = null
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
    touch-action: none;
    &.is-drawing {
      cursor: crosshair;
    }
  }
  &__bg {
    cursor: grab;
  }
  &__preview {
    fill: rgba(var(--colorPrimary-rgb), 0.15);
    stroke: var(--colorPrimary);
    stroke-width: 2;
    stroke-dasharray: 4 4;
    pointer-events: none;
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
    flex-wrap: wrap;
    max-width: calc(100% - var(--spacing-s) * 2);
  }
  &__divider {
    width: 1px;
    height: 24px;
    background: var(--colorBorderDefault);
    margin: 0 var(--spacing-xxs);
  }
  &__zoom {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextSecondary);
    min-width: 44px;
    text-align: center;
  }
  &__tool-hint {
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
    color: var(--colorTextSecondary);
    pointer-events: none;
    box-shadow: var(--boxShadowLite);
  }
}
</style>
