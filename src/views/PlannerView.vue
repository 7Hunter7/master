<template>
  <div class="planner-view">
    <header class="planner-view__header">
      <div>
        <h1 class="planner-view__title">Планировщик: {{ project?.name ?? 'Проект не выбран' }}</h1>
        <p v-if="project" class="planner-view__meta">
          Помещений: {{ project.rooms.length }} · Точек: {{ totalPoints }} · Позиций в смете:
          {{ project.items.length }}
        </p>
      </div>
      <div class="planner-view__actions">
        <UniversalButton
          variant="secondary"
          left-icon="/icons/printing-page.svg"
          :disabled="!project || project.points.length === 0"
          @click="exportPlan"
        >
          Экспорт плана
        </UniversalButton>
        <UniversalButton
          variant="secondary"
          left-icon="/icons/refresh.svg"
          :disabled="!project || project.points.length === 0"
          @click="syncEstimate"
        >
          Синхронизировать смету
        </UniversalButton>
        <UniversalButton
          variant="primary"
          left-icon="/icons/add.svg"
          :disabled="!project"
          @click="openAddRoom"
        >
          Добавить помещение
        </UniversalButton>
      </div>
    </header>

    <UniversalErrorState
      v-if="!project"
      title="Проект не выбран"
      message="Выберите проект в списке или создайте новый"
      :show-retry="false"
    />

    <UniversalEmptyState
      v-else-if="project.rooms.length === 0"
      icon="/icons/home.svg"
      title="Помещений пока нет"
      description="Добавьте первое помещение (кухня, гостиная, ванная) — затем точки"
    >
      <template #actions>
        <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="openAddRoom">
          Добавить помещение
        </UniversalButton>
      </template>
    </UniversalEmptyState>

    <template v-else>
      <div class="planner-view__tabs">
        <button
          type="button"
          class="planner-tab"
          :class="{ 'is-active': activeTab === 'list' }"
          @click="activeTab = 'list'"
        >
          Список
        </button>
        <button
          type="button"
          class="planner-tab"
          :class="{ 'is-active': activeTab === 'canvas' }"
          @click="activeTab = 'canvas'"
        >
          Холст
        </button>
      </div>

      <div v-if="activeTab === 'list'" class="planner-view__rooms">
        <section v-for="room in project.rooms" :key="room.id" class="room-card">
          <header class="room-card__header">
            <input
              v-if="editingRoomId === room.id"
              ref="roomNameInput"
              v-model="draftRoomName"
              class="room-card__name-input"
              @keydown.enter.prevent="commitRoomName(room)"
              @keydown.esc.prevent="cancelRoomName"
              @blur="commitRoomName(room)"
            />
            <h2
              v-else
              class="room-card__name"
              title="Двойной клик — переименовать"
              @dblclick="startRoomNameEdit(room)"
            >
              {{ room.name }}
            </h2>

            <div class="room-card__header-actions">
              <UniversalButton
                variant="secondary"
                size="sm"
                left-icon="/icons/add.svg"
                @click="openAddPoint(room.id)"
              >
                Точка
              </UniversalButton>
              <UniversalButton
                variant="secondary"
                size="sm"
                left-icon="/icons/checklist.svg"
                @click="openTemplateMenu(room)"
              >
                Шаблон
              </UniversalButton>
              <UniversalButton
                variant="ghost"
                size="sm"
                minimal
                rounded
                left-icon="/icons/close.svg"
                aria-label="Удалить помещение"
                @click="confirmRemoveRoom(room)"
              />
            </div>
          </header>

          <div v-if="pointsByRoom(room.id).length === 0" class="room-card__empty">
            Точек пока нет. Нажмите «Точка» или «Шаблон», чтобы добавить.
          </div>

          <ul v-else class="room-card__points">
            <li v-for="point in pointsByRoom(room.id)" :key="point.id" class="point-row">
              <div class="point-row__icon">
                <UniversalIcon
                  :icon="getPointMeta(point.type).icon"
                  :size="20"
                  :hover-effect="false"
                  color="var(--colorTextSecondary)"
                />
              </div>

              <div class="point-row__main">
                <span class="point-row__label">
                  {{ getPointMeta(point.type).label }}
                </span>
                <span v-if="point.note" class="point-row__note">
                  {{ point.note }}
                </span>
              </div>

              <div class="point-row__qty">
                <UniversalInput
                  :model-value="point.quantity"
                  type="number"
                  size="sm"
                  :min="1"
                  :step="1"
                  @update:model-value="(v) => updatePointQty(point, v)"
                />
              </div>

              <div class="point-row__actions">
                <UniversalButton
                  variant="ghost"
                  size="sm"
                  minimal
                  rounded
                  left-icon="/icons/edit-pencil.svg"
                  aria-label="Заметка"
                  @click="openNoteEdit(point)"
                />
                <UniversalButton
                  variant="ghost"
                  size="sm"
                  minimal
                  rounded
                  left-icon="/icons/close.svg"
                  aria-label="Удалить точку"
                  @click="removePointById(point.id)"
                />
              </div>
            </li>
          </ul>
        </section>
      </div>

      <div v-else class="planner-view__canvas-block">
        <div class="planner-view__canvas-actions">
          <UniversalButton
            variant="secondary"
            size="sm"
            left-icon="/icons/grid.svg"
            :disabled="!project || project.points.length === 0"
            @click="placeAllPoints"
          >
            Разместить все точки
          </UniversalButton>
          <span v-if="unplacedCount > 0" class="planner-view__unplaced-info">
            Не размещено: {{ unplacedCount }}
          </span>
        </div>

        <PlannerCanvas
          :points="project.points"
          :rooms="project.rooms"
          @move-point="handleMovePoint"
          @edit-point="openNoteEdit"
          @edit-room="openRoomEdit"
          @select-point="selectedPointId = $event"
          @select-room="selectedRoomId = $event"
          @draw-room="handleDrawRoom"
          @move-room="handleMoveRoom"
          @resize-room="handleResizeRoom"
        />
      </div>
    </template>

    <UniversalModal
      :visible="showAddRoomModal"
      title="Новое помещение"
      confirm-text="Добавить"
      :is-confirm-disabled="!newRoomName.trim()"
      @confirm="handleAddRoom"
      @close="showAddRoomModal = false"
      @update:visible="showAddRoomModal = $event"
    >
      <div class="room-modal">
        <UniversalInput
          v-model="newRoomName"
          label="Название"
          placeholder="Например: Кухня"
          required
          clearable
        />

        <div class="room-modal__templates">
          <p class="room-modal__templates-label">Шаблон точек (опционально)</p>
          <div class="room-templates-grid">
            <label
              v-for="tpl in ROOM_TEMPLATES"
              :key="tpl.id"
              class="room-template"
              :class="{ 'is-selected': newRoomTemplateId === tpl.id }"
            >
              <input type="radio" :value="tpl.id" v-model="newRoomTemplateId" />
              <span class="room-template__name">{{ tpl.name }}</span>
              <span class="room-template__count">
                {{ tpl.items.length > 0 ? `${tpl.items.length} поз.` : 'без точек' }}
              </span>
            </label>
          </div>
        </div>
      </div>
    </UniversalModal>

    <UniversalModal
      :visible="showAddPointModal"
      title="Новая точка"
      confirm-text="Добавить"
      :is-confirm-disabled="!newPointType"
      @confirm="handleAddPoint"
      @close="showAddPointModal = false"
      @update:visible="showAddPointModal = $event"
    >
      <div class="point-modal">
        <UniversalDropdown
          v-model="newPointType"
          :options="pointTypeOptions"
          label="Тип точки"
          placeholder="Выберите тип"
          required
        />

        <div class="point-modal__group">
          <UniversalCheckBox
            v-model:state="newPointAsGroup"
            label="Добавить как группу (например, 5 розеток в ряд)"
            size="small"
          />
          <UniversalInput
            v-model="newPointQuantity"
            type="number"
            label="Количество"
            :min="1"
            :step="1"
            :disabled="!newPointAsGroup"
            required
          />
        </div>

        <UniversalInput
          v-model="newPointNote"
          label="Заметка (опционально)"
          placeholder="Например: под телевизор"
        />
      </div>
    </UniversalModal>

    <UniversalModal
      :visible="showTemplateModal"
      title="Добавить по шаблону"
      :show-actions="false"
      @close="showTemplateModal = false"
      @update:visible="showTemplateModal = $event"
    >
      <div class="template-modal">
        <p class="template-modal__hint">
          Выберите шаблон — точки добавятся в помещение «{{ templateRoomName }}»
        </p>
        <div class="room-templates-grid">
          <button
            v-for="tpl in ROOM_TEMPLATES"
            :key="tpl.id"
            type="button"
            class="room-template room-template--button"
            :disabled="tpl.items.length === 0"
            @click="applyTemplateToRoom(tpl)"
          >
            <span class="room-template__name">{{ tpl.name }}</span>
            <span class="room-template__count">
              {{ tpl.items.length > 0 ? `${tpl.items.length} поз.` : 'без точек' }}
            </span>
          </button>
        </div>
        <div class="template-modal__actions">
          <UniversalButton variant="secondary" @click="showTemplateModal = false">
            Отмена
          </UniversalButton>
        </div>
      </div>
    </UniversalModal>

    <UniversalModal
      :visible="showNoteModal"
      title="Заметка к точке"
      confirm-text="Сохранить"
      @confirm="handleSaveNote"
      @close="showNoteModal = false"
      @update:visible="showNoteModal = $event"
    >
      <UniversalInput
        v-model="noteDraft"
        label="Заметка"
        placeholder="Например: у входа, под ТВ"
        clearable
      />
    </UniversalModal>

    <UniversalModal
      :visible="showRoomEditModal"
      title="Помещение"
      confirm-text="Сохранить"
      :is-confirm-disabled="!roomEditName.trim()"
      @confirm="handleSaveRoomEdit"
      @close="showRoomEditModal = false"
      @update:visible="showRoomEditModal = $event"
    >
      <div class="room-edit-modal">
        <UniversalInput
          v-model="roomEditName"
          label="Название"
          placeholder="Например: Кухня"
          required
          clearable
        />
        <UniversalButton
          variant="secondary"
          left-icon="/icons/trash.svg"
          @click="handleDeleteRoomFromModal"
        >
          Удалить помещение
        </UniversalButton>
      </div>
    </UniversalModal>

    <!-- Печатная версия плана -->
    <div class="print-only">
      <h1>План точек: {{ project?.name }}</h1>
      <p class="print-only__meta">
        Дата: {{ new Date().toLocaleDateString('ru-RU') }} · Помещений:
        {{ project?.rooms.length ?? 0 }} · Точек: {{ totalPoints }}
      </p>

      <div v-if="placedRoomsForPrint.length > 0" class="print-only__canvas">
        <svg :viewBox="`0 0 ${PRINT_CANVAS_WIDTH} ${PRINT_CANVAS_HEIGHT}`" class="print-only__svg">
          <g v-for="room in placedRoomsForPrint" :key="room.id">
            <rect
              :x="room.x"
              :y="room.y"
              :width="room.width"
              :height="room.height"
              fill="none"
              stroke="#333"
              stroke-width="1.5"
              stroke-dasharray="4 3"
            />
            <text
              :x="(room.x ?? 0) + 6"
              :y="(room.y ?? 0) + 16"
              font-size="12"
              font-weight="600"
              fill="#333"
            >
              {{ room.name }}
            </text>
          </g>
          <g
            v-for="point in placedPointsForPrint"
            :key="point.id"
            :transform="`translate(${point.x}, ${point.y})`"
          >
            <circle r="12" fill="#fff" stroke="#333" stroke-width="1.5" />
            <text text-anchor="middle" y="4" font-size="10" fill="#333">
              {{ getPointShortLabel(point.type) }}
            </text>
          </g>
        </svg>
      </div>

      <table class="print-only__table">
        <thead>
          <tr>
            <th>Помещение</th>
            <th>Тип точки</th>
            <th>Кол-во</th>
            <th>Заметка</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="room in exportData.rooms" :key="room.roomName">
            <tr v-if="room.points.length === 0">
              <td class="col-room">{{ room.roomName }}</td>
              <td colspan="3">—</td>
            </tr>
            <tr v-for="(pt, idx) in room.points" :key="idx">
              <td v-if="idx === 0" :rowspan="room.points.length" class="col-room">
                {{ room.roomName }}
              </td>
              <td class="col-type">{{ pt.label }}</td>
              <td class="col-qty">{{ pt.quantity }}</td>
              <td class="col-note">{{ pt.note ?? '—' }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useProjectStore } from '@/stores/useProjectStore'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'
import UniversalInput from '@/components/UI/UniversalInput.vue'
import UniversalDropdown from '@/components/UI/UniversalDropdown.vue'
import UniversalCheckBox from '@/components/UI/UniversalCheckBox.vue'
import UniversalModal from '@/components/UI/UniversalModal.vue'
import UniversalEmptyState from '@/components/UI/UniversalEmptyState.vue'
import UniversalErrorState from '@/components/UI/UniversalErrorState.vue'
import PlannerCanvas from '@/components/planner/PlannerCanvas.vue'
import { buildEstimateFromPoints, buildPlannerExport } from '@/composables/usePointsToEstimate'
import { ROOM_TEMPLATES, type RoomTemplate } from '@/data/roomTemplates'
import {
  POINT_TYPES,
  getPointTypeMeta,
  type PointType,
  type Room,
  type Point,
} from '@/types/estimate'
import type { DropdownOption } from '@/components/UI/UniversalDropdown.vue'

const store = useProjectStore()
const { activeProject: project } = storeToRefs(store)

/* ---------- Вкладки ---------- */
const activeTab = ref<'list' | 'canvas'>('list')
const selectedPointId = ref<string | null>(null)
const selectedRoomId = ref<string | null>(null)

/* ---------- Общие ---------- */
const totalPoints = computed<number>(() =>
  (project.value?.points ?? []).reduce((s, p) => s + p.quantity, 0),
)

const unplacedCount = computed<number>(
  () => (project.value?.points ?? []).filter((p) => p.x === undefined || p.y === undefined).length,
)

const exportData = computed(() =>
  project.value ? buildPlannerExport(project.value) : { rooms: [], totalPoints: 0 },
)

/* ---------- Помещения ---------- */
const showAddRoomModal = ref(false)
const newRoomName = ref('')
const newRoomTemplateId = ref<string>('empty')

const editingRoomId = ref<string | null>(null)
const draftRoomName = ref('')
const roomNameInput = ref<HTMLInputElement | null>(null)

function openAddRoom(): void {
  newRoomName.value = ''
  newRoomTemplateId.value = 'empty'
  showAddRoomModal.value = true
}

function handleAddRoom(): void {
  if (!project.value) return
  const name = newRoomName.value.trim()
  if (!name) return

  const room = store.addRoom(project.value.id, name)

  const tpl = ROOM_TEMPLATES.find((t) => t.id === newRoomTemplateId.value)
  if (tpl && tpl.items.length > 0) {
    for (const item of tpl.items) {
      store.addPoint(project.value.id, room.id, item.type, item.quantity, item.note)
    }
  }

  showAddRoomModal.value = false
  newRoomName.value = ''
  newRoomTemplateId.value = 'empty'
}

function startRoomNameEdit(room: Room): void {
  editingRoomId.value = room.id
  draftRoomName.value = room.name
  nextTick(() => {
    const el = document.querySelector<HTMLInputElement>('.room-card__name-input')
    el?.focus()
    el?.select()
  })
}

function commitRoomName(room: Room): void {
  if (!project.value || editingRoomId.value !== room.id) return
  const name = draftRoomName.value.trim()
  if (name && name !== room.name) {
    store.renameRoom(project.value.id, room.id, name)
  }
  editingRoomId.value = null
  draftRoomName.value = ''
}

function cancelRoomName(): void {
  editingRoomId.value = null
  draftRoomName.value = ''
}

function confirmRemoveRoom(room: Room): void {
  if (!project.value) return
  const count = (project.value.points ?? []).filter((p) => p.roomId === room.id).length
  const ok = window.confirm(
    count > 0
      ? `Удалить помещение «${room.name}» и ${count} точек?`
      : `Удалить помещение «${room.name}»?`,
  )
  if (!ok) return
  store.removeRoom(project.value.id, room.id)
}

/* ---------- Точки ---------- */
const showAddPointModal = ref(false)
const newPointRoomId = ref<string | null>(null)
const newPointType = ref<PointType | null>(null)
const newPointQuantity = ref<number>(1)
const newPointNote = ref('')
const newPointAsGroup = ref<boolean>(false)

const pointTypeOptions = computed<DropdownOption[]>(() =>
  POINT_TYPES.map((m) => ({
    value: m.type,
    label: m.label,
  })),
)

function pointsByRoom(roomId: string): Point[] {
  return (project.value?.points ?? []).filter((p) => p.roomId === roomId)
}

function getPointMeta(type: PointType) {
  return getPointTypeMeta(type)
}

function openAddPoint(roomId: string): void {
  newPointRoomId.value = roomId
  newPointType.value = null
  newPointQuantity.value = 1
  newPointNote.value = ''
  newPointAsGroup.value = false
  showAddPointModal.value = true
}

function handleAddPoint(): void {
  if (!project.value || !newPointRoomId.value || !newPointType.value) return
  const qty = newPointAsGroup.value ? Math.max(1, Math.floor(newPointQuantity.value || 1)) : 1
  store.addPoint(
    project.value.id,
    newPointRoomId.value,
    newPointType.value,
    qty,
    newPointNote.value.trim() || undefined,
  )
  showAddPointModal.value = false
}

function updatePointQty(point: Point, value: unknown): void {
  if (!project.value) return
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 1) return
  store.updatePoint(project.value.id, point.id, { quantity: Math.floor(n) })
}

function removePointById(pointId: string): void {
  if (!project.value) return
  store.removePoint(project.value.id, pointId)
}

/* ---------- Шаблоны ---------- */
const showTemplateModal = ref(false)
const templateRoomId = ref<string | null>(null)
const templateRoomName = ref('')

function openTemplateMenu(room: Room): void {
  templateRoomId.value = room.id
  templateRoomName.value = room.name
  showTemplateModal.value = true
}

function applyTemplateToRoom(tpl: RoomTemplate): void {
  if (!project.value || !templateRoomId.value) return
  for (const item of tpl.items) {
    store.addPoint(project.value.id, templateRoomId.value, item.type, item.quantity, item.note)
  }
  showTemplateModal.value = false
  templateRoomId.value = null
  templateRoomName.value = ''
}

/* ---------- Заметка ---------- */
const showNoteModal = ref(false)
const noteDraft = ref('')
const notePointId = ref<string | null>(null)

function openNoteEdit(point: Point): void {
  notePointId.value = point.id
  noteDraft.value = point.note ?? ''
  showNoteModal.value = true
}

function handleSaveNote(): void {
  if (!project.value || !notePointId.value) return
  store.updatePoint(project.value.id, notePointId.value, {
    note: noteDraft.value.trim() || undefined,
  })
  showNoteModal.value = false
  notePointId.value = null
  noteDraft.value = ''
}

/* ---------- Редактирование комнаты с холста ---------- */
const showRoomEditModal = ref(false)
const roomEditId = ref<string | null>(null)
const roomEditName = ref('')

function openRoomEdit(room: Room): void {
  roomEditId.value = room.id
  roomEditName.value = room.name
  showRoomEditModal.value = true
}

function handleSaveRoomEdit(): void {
  if (!project.value || !roomEditId.value) return
  const name = roomEditName.value.trim()
  if (name) {
    store.renameRoom(project.value.id, roomEditId.value, name)
  }
  showRoomEditModal.value = false
  roomEditId.value = null
  roomEditName.value = ''
}

function handleDeleteRoomFromModal(): void {
  if (!project.value || !roomEditId.value) return
  const room = project.value.rooms.find((r) => r.id === roomEditId.value)
  if (!room) return
  const count = (project.value.points ?? []).filter((p) => p.roomId === room.id).length
  const ok = window.confirm(
    count > 0
      ? `Удалить помещение «${room.name}» и ${count} точек?`
      : `Удалить помещение «${room.name}»?`,
  )
  if (!ok) return
  store.removeRoom(project.value.id, room.id)
  showRoomEditModal.value = false
  roomEditId.value = null
  roomEditName.value = ''
}

/* ---------- Холст: обработчики ---------- */
function handleMovePoint(pointId: string, x: number, y: number): void {
  if (!project.value) return
  store.updatePointPosition(project.value.id, pointId, x, y)
}

function handleMoveRoom(roomId: string, x: number, y: number): void {
  if (!project.value) return
  const room = project.value.rooms.find((r) => r.id === roomId)
  if (!room) return
  store.updateRoomRect(project.value.id, roomId, {
    x,
    y,
    width: room.width ?? 200,
    height: room.height ?? 150,
  })
}

function handleResizeRoom(
  roomId: string,
  rect: { x: number; y: number; width: number; height: number },
): void {
  if (!project.value) return
  store.updateRoomRect(project.value.id, roomId, rect)
}

function handleDrawRoom(rect: { x: number; y: number; width: number; height: number }): void {
  if (!project.value) return
  // Создаём комнату с именем «Комната N» и сразу ставим прямоугольник
  const name = `Комната ${project.value.rooms.length + 1}`
  const room = store.addRoom(project.value.id, name)
  store.updateRoomRect(project.value.id, room.id, rect)
}

/* ---------- «Разместить все» ---------- */
function placeAllPoints(): void {
  if (!project.value) return
  const unplaced = project.value.points.filter((p) => p.x === undefined || p.y === undefined)
  if (unplaced.length === 0) {
    window.alert('Все точки уже размещены')
    return
  }

  // Раскладка: для каждой комнаты — сетка внутри её прямоугольника (если есть),
  // иначе — общая сетка 6×N
  const roomsWithRect = project.value.rooms.filter(
    (r) =>
      r.x !== undefined && r.y !== undefined && r.width !== undefined && r.height !== undefined,
  )

  const roomMap = new Map(project.value.rooms.map((r) => [r.id, r]))

  // Если у комнаты есть прямоугольник — раскладываем точки внутри него
  // иначе — в общую сетку 6×N
  const unplacedByRoom = new Map<string, Point[]>()
  for (const p of unplaced) {
    const list = unplacedByRoom.get(p.roomId) ?? []
    list.push(p)
    unplacedByRoom.set(p.roomId, list)
  }

  for (const [roomId, points] of unplacedByRoom.entries()) {
    const room = roomMap.get(roomId)
    const rect =
      room &&
      room.x !== undefined &&
      room.y !== undefined &&
      room.width !== undefined &&
      room.height !== undefined
        ? { x: room.x, y: room.y, width: room.width, height: room.height }
        : null

    if (rect) {
      // Сетка внутри прямоугольника: 3 колонки, отступ 30 см
      const cols = 3
      const pad = 30
      const cellW = (rect.width - pad * 2) / cols
      const cellH = 60
      points.forEach((p, idx) => {
        const col = idx % cols
        const row = Math.floor(idx / cols)
        const x = rect.x + pad + cellW * (col + 0.5)
        const y = rect.y + pad + 20 + cellH * row
        store.updatePointPosition(project.value.id, p.id, x, y)
      })
    } else {
      // Общая сетка
      const cols = 6
      points.forEach((p, idx) => {
        const col = idx % cols
        const row = Math.floor(idx / cols)
        store.updatePointPosition(project.value.id, p.id, 100 + col * 100, 100 + row * 100)
      })
    }
  }
}

/* ---------- Синхронизация / экспорт ---------- */
function syncEstimate(): void {
  if (!project.value) return
  const newItems = buildEstimateFromPoints(project.value)
  store.replaceItems(project.value.id, newItems)
  window.alert(`Смета обновлена. Позиций: ${newItems.length}`)
}

function exportPlan(): void {
  window.print()
}

/* ---------- Печать: computed ---------- */
const PRINT_CANVAS_WIDTH = 1200
const PRINT_CANVAS_HEIGHT = 800

const placedPointsForPrint = computed(() =>
  (project.value?.points ?? []).filter((p) => p.x !== undefined && p.y !== undefined),
)

const placedRoomsForPrint = computed(() =>
  (project.value?.rooms ?? []).filter(
    (r) =>
      r.x !== undefined && r.y !== undefined && r.width !== undefined && r.height !== undefined,
  ),
)

const SHORT_LABELS: Record<PointType, string> = {
  socket_1: 'Р1',
  socket_2: 'Р2',
  socket_3: 'Р3',
  socket_4: 'Р4',
  socket_5: 'Р5',
  switch_1: 'В1',
  switch_2: 'В2',
  switch_3: 'В3',
  switch_pass: 'ВП',
  lamp: 'СВ',
  'socket-lamp': 'П',
  junction_box: 'РК',
  breaker_6a: 'А6',
  breaker_10a: 'А10',
  breaker_16a: 'А16',
  breaker_20a: 'А20',
  breaker_25a: 'А25',
  breaker_32a: 'А32',
  breaker_40a: 'А40',
  breaker_63a: 'А63',
}

function getPointShortLabel(type: PointType): string {
  return SHORT_LABELS[type] ?? '?'
}

/* ---------- Сброс при смене проекта ---------- */
watch(project, () => {
  editingRoomId.value = null
  draftRoomName.value = ''
  showAddRoomModal.value = false
  showAddPointModal.value = false
  showTemplateModal.value = false
  showNoteModal.value = false
  showRoomEditModal.value = false
  roomEditId.value = null
  roomEditName.value = ''
  selectedPointId.value = null
  selectedRoomId.value = null
})
</script>

<style lang="scss" scoped>
.planner-view {
  padding: var(--spacing-l);
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-l);
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--spacing-m);
    flex-wrap: wrap;
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--subtitleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    margin: 0;
  }
  &__meta {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
    margin-top: var(--spacing-xxs);
  }
  &__actions {
    display: flex;
    gap: var(--spacing-s);
    flex-wrap: wrap;
  }
  &__tabs {
    display: flex;
    gap: var(--spacing-xxs);
    border-bottom: var(--borderDefault);
    margin-bottom: var(--spacing-m);
  }
  &__rooms {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-m);
  }
  &__canvas-block {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-s);
  }
  &__canvas-actions {
    display: flex;
    align-items: center;
    gap: var(--spacing-s);
    flex-wrap: wrap;
  }
  &__unplaced-info {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
}
.planner-tab {
  padding: var(--spacing-xs) var(--spacing-m);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  font-family: var(--fontFamilyHeading);
  font-size: var(--defaultFontSize);
  font-weight: var(--textFontWeight);
  color: var(--colorTextSecondary);
  cursor: pointer;
  transition: var(--transitionAll);
  &:hover {
    color: var(--colorTextPrimary);
  }
  &.is-active {
    color: var(--colorPrimary);
    border-bottom-color: var(--colorPrimary);
  }
}
.room-card {
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  background: var(--colorBackgroundPrimary);
  overflow: hidden;
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--spacing-s);
    padding: var(--spacing-s) var(--spacing-m);
    background: var(--colorBackgroundSecondary);
    border-bottom: var(--borderDefault);
    flex-wrap: wrap;
  }
  &__name {
    margin: 0;
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    cursor: text;
    word-break: break-word;
  }
  &__name-input {
    flex: 1;
    min-width: 0;
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    background: transparent;
    border: none;
    border-bottom: 2px solid var(--colorPrimary);
    outline: none;
  }
  &__header-actions {
    display: flex;
    gap: var(--spacing-xs);
    flex-shrink: 0;
    flex-wrap: wrap;
  }
  &__empty {
    padding: var(--spacing-m);
    text-align: center;
    color: var(--colorTextTertiary);
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
  }
  &__points {
    list-style: none;
    margin: 0;
    padding: 0;
  }
}

.point-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-s);
  padding: var(--spacing-s) var(--spacing-m);
  border-bottom: var(--borderDefault);
  &:last-child {
    border-bottom: none;
  }
  &__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
  }
  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  &__label {
    font-family: var(--fontFamilyBody);
    font-size: var(--defaultFontSize);
    color: var(--colorTextPrimary);
  }
  &__note {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
  &__qty {
    flex-shrink: 0;
    width: 100px;
  }
  &__actions {
    display: flex;
    gap: var(--spacing-xxs);
    flex-shrink: 0;
  }
}

.room-modal,
.point-modal,
.template-modal,
.room-edit-modal {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-m);
}
.room-modal__templates-label,
.template-modal__hint {
  font-family: var(--fontFamilyBody);
  font-size: var(--descriptionFontSize);
  color: var(--colorTextSecondary);
  margin: 0;
}
.room-templates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: var(--spacing-s);
}
.room-template {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--spacing-s);
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  background: var(--colorBackgroundSecondary);
  cursor: pointer;
  transition: var(--transitionAll);
  text-align: left;
  font-family: var(--fontFamilyBody);
  &:hover {
    border-color: var(--colorPrimary);
  }
  &.is-selected {
    border-color: var(--colorPrimary);
    background: rgba(var(--colorPrimary-rgb), 0.1);
  }
  &--button {
    width: 100%;
    font: inherit;
    color: inherit;
    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
  input[type='radio'] {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  &__name {
    font-family: var(--fontFamilyHeading);
    font-size: var(--defaultFontSize);
    font-weight: var(--textFontWeight);
    color: var(--colorTextPrimary);
  }
  &__count {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
}
.template-modal__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-s);
  margin-top: var(--spacing-s);
}
.point-modal__group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
}
.print-only {
  display: none;
}

@media print {
  .planner-view__header,
  .planner-view__tabs,
  .planner-view__rooms,
  .planner-view__canvas-block {
    display: none !important;
  }
}
</style>
