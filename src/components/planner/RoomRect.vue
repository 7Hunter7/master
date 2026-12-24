<template>
  <g
    class="room-rect"
    :class="{ 'is-selected': selected, 'is-drawing': drawing }"
    @pointerdown.stop="$emit('pointer-down', $event)"
    @dblclick.stop="$emit('dblclick', $event)"
  >
    <rect
      :x="x"
      :y="y"
      :width="width"
      :height="height"
      :fill="fillColor"
      :stroke="strokeColor"
      :stroke-width="selected ? 3 : 2"
      stroke-dasharray="6 4"
      class="room-rect__rect"
      vector-effect="non-scaling-stroke"
    />

    <text :x="x + 8" :y="y + 20" class="room-rect__name" :fill="strokeColor">
      {{ name }}
    </text>

    <text :x="x + width - 8" :y="y + height - 8" text-anchor="end" class="room-rect__size">
      {{ widthCm }} × {{ heightCm }} см
    </text>

    <template v-if="selected && showHandles">
      <circle
        v-for="handle in handles"
        :key="handle.id"
        :cx="handle.cx"
        :cy="handle.cy"
        r="6"
        class="room-rect__handle"
        @pointerdown.stop="$emit('handle-pointer-down', handle.id, $event)"
      />
    </template>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { hexToRgba } from '@/composables/useRoomColors'

const props = withDefaults(
  defineProps<{
    x: number
    y: number
    width: number
    height: number
    name: string
    color?: string
    selected?: boolean
    drawing?: boolean
    showHandles?: boolean
  }>(),
  {
    color: '#6366f1',
    selected: false,
    drawing: false,
    showHandles: true,
  },
)

defineEmits<{
  (e: 'pointer-down', event: PointerEvent): void
  (e: 'dblclick', event: MouseEvent): void
  (e: 'handle-pointer-down', handleId: string, event: PointerEvent): void
}>()

const fillColor = computed(() => hexToRgba(props.color, 0.12))
const strokeColor = computed(() => props.color)

const widthCm = computed(() => Math.round(props.width))
const heightCm = computed(() => Math.round(props.height))

/** Ручки для ресайза: 4 угла + 4 середины сторон */
const handles = computed(() => {
  const { x, y, width, height } = props
  return [
    { id: 'nw', cx: x, cy: y },
    { id: 'n', cx: x + width / 2, cy: y },
    { id: 'ne', cx: x + width, cy: y },
    { id: 'e', cx: x + width, cy: y + height / 2 },
    { id: 'se', cx: x + width, cy: y + height },
    { id: 's', cx: x + width / 2, cy: y + height },
    { id: 'sw', cx: x, cy: y + height },
    { id: 'w', cx: x, cy: y + height / 2 },
  ]
})
</script>

<style lang="scss" scoped>
.room-rect {
  cursor: move;
  user-select: none;
  &__rect {
    transition:
      fill 0.15s ease,
      stroke 0.15s ease;
    pointer-events: all;
  }
  &.is-selected &__rect,
  &:hover &__rect {
    fill: rgba(var(--colorPrimary-rgb), 0.15);
  }
  &.is-drawing &__rect {
    stroke-dasharray: none;
    stroke-width: 2.5;
  }
  &__name {
    font-family: var(--fontFamilyHeading);
    font-size: 14px;
    font-weight: var(--titleFontWeight);
    pointer-events: none;
    user-select: none;
  }
  &__size {
    font-family: var(--fontFamilyBody);
    font-size: 10px;
    fill: var(--colorTextTertiary);
    pointer-events: none;
    user-select: none;
  }
  &__handle {
    fill: var(--colorBackgroundPrimary);
    stroke: var(--colorPrimary);
    stroke-width: 2;
    cursor: pointer;
    &:hover {
      fill: var(--colorPrimary);
    }
  }
}
</style>
