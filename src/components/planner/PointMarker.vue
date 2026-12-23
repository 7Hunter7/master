<template>
  <g
    class="point-marker"
    :class="{ 'is-dragging': dragging, 'is-selected': selected }"
    :transform="`translate(${x}, ${y})`"
    @pointerdown.stop="$emit('pointer-down', $event)"
    @dblclick.stop="$emit('dblclick', $event)"
  >
    <circle class="point-marker__circle" :r="radius" />

    <image
      :href="meta.icon"
      :x="-iconSize / 2"
      :y="-iconSize / 2"
      :width="iconSize"
      :height="iconSize"
      class="point-marker__icon"
      preserveAspectRatio="xMidYMid meet"
    />

    <text v-if="quantity > 1" class="point-marker__qty" :x="radius + 4" :y="-radius + 12">
      ×{{ quantity }}
    </text>

    <text v-if="note" class="point-marker__note" :x="0" :y="radius + 14" text-anchor="middle">
      {{ shortNote }}
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getPointTypeMeta, type Point } from '@/types/estimate'

const props = withDefaults(
  defineProps<{
    point: Point
    x: number
    y: number
    radius?: number
    iconSize?: number
    dragging?: boolean
    selected?: boolean
  }>(),
  {
    radius: 14,
    iconSize: 16,
    dragging: false,
    selected: false,
  },
)

defineEmits<{
  (e: 'pointer-down', event: PointerEvent): void
  (e: 'dblclick', event: MouseEvent): void
}>()

const meta = computed(() => getPointTypeMeta(props.point.type))
const quantity = computed(() => props.point.quantity)

/** Сокращаем заметку до 20 символов */
const shortNote = computed(() => {
  const n = props.point.note?.trim()
  if (!n) return ''
  return n.length > 20 ? n.slice(0, 20) + '…' : n
})
</script>

<style lang="scss" scoped>
.point-marker {
  cursor: grab;
  user-select: none;
  &.is-dragging {
    cursor: grabbing;
  }
  &__circle {
    fill: var(--colorBackgroundPrimary);
    stroke: var(--colorPrimary);
    stroke-width: 2;
    transition:
      fill 0.15s ease,
      stroke 0.15s ease;
  }
  &.is-selected &__circle,
  &:hover &__circle {
    fill: rgba(var(--colorPrimary-rgb), 0.1);
    stroke-width: 2.5;
  }
  &.is-dragging &__circle {
    fill: rgba(var(--colorPrimary-rgb), 0.2);
    stroke-width: 3;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.25));
  }
  &__icon {
    pointer-events: none;
    /* Иконка — SVG-файл, цвет через CSS не применится.
       Если нужен цветной — используем filter: invert. */
    opacity: 0.9;
  }
  &__qty {
    font-family: var(--fontFamilyHeading);
    font-size: 11px;
    font-weight: var(--titleFontWeight);
    fill: var(--colorPrimary);
    pointer-events: none;
  }
  &__note {
    font-family: var(--fontFamilyBody);
    font-size: 9px;
    fill: var(--colorTextTertiary);
    pointer-events: none;
  }
}
</style>
