<template>
  <div class="planner-view">
    <header class="planner-view__header">
      <div>
        <h1 class="planner-view__title">Планировщик: {{ project?.name ?? 'Проект не выбран' }}</h1>
        <p v-if="project" class="planner-view__meta">
          Помещений: {{ project.rooms.length }} · Точек: {{ project.points.length }} · Позиций в
          смете: {{ project.items.length }}
        </p>
      </div>
      <div class="planner-view__actions">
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
      description="Добавьте первое помещение (кухня, гостиная, ванная) — затем точки (розетки, выключатели, светильники)"
    >
      <template #actions>
        <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="openAddRoom">
          Добавить помещение
        </UniversalButton>
      </template>
    </UniversalEmptyState>

    <div v-else class="planner-view__rooms">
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
          Точек пока нет. Нажмите «Точка», чтобы добавить розетку, выключатель или светильник.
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

    <UniversalModal
      :visible="showAddRoomModal"
      title="Новое помещение"
      confirm-text="Добавить"
      :is-confirm-disabled="!newRoomName.trim()"
      @confirm="handleAddRoom"
      @close="showAddRoomModal = false"
      @update:visible="showAddRoomModal = $event"
    >
      <UniversalInput
        v-model="newRoomName"
        label="Название"
        placeholder="Например: Кухня"
        required
        clearable
      />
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
        <UniversalInput
          v-model="newPointQuantity"
          type="number"
          label="Количество"
          :min="1"
          :step="1"
          required
        />
        <UniversalInput
          v-model="newPointNote"
          label="Заметка (опционально)"
          placeholder="Например: под телевизор"
        />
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
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useProjectStore } from '@/stores/useProjectStore'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'
import UniversalInput from '@/components/UI/UniversalInput.vue'
import UniversalDropdown from '@/components/UI/UniversalDropdown.vue'
import UniversalModal from '@/components/UI/UniversalModal.vue'
import UniversalEmptyState from '@/components/UI/UniversalEmptyState.vue'
import UniversalErrorState from '@/components/UI/UniversalErrorState.vue'
import { buildEstimateFromPoints } from '@/composables/usePointsToEstimate'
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

/* ---------- Помещения ---------- */
const showAddRoomModal = ref(false)
const newRoomName = ref('')

const editingRoomId = ref<string | null>(null)
const draftRoomName = ref('')
const roomNameInput = ref<HTMLInputElement | null>(null)

function openAddRoom(): void {
  newRoomName.value = ''
  showAddRoomModal.value = true
}

function handleAddRoom(): void {
  if (!project.value) return
  const name = newRoomName.value.trim()
  if (!name) return
  store.addRoom(project.value.id, name)
  showAddRoomModal.value = false
  newRoomName.value = ''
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
  const ok = window.confirm(`Удалить помещение «${room.name}» и все её точки?`)
  if (!ok) return
  store.removeRoom(project.value.id, room.id)
}

/* ---------- Точки ---------- */
const showAddPointModal = ref(false)
const newPointRoomId = ref<string | null>(null)
const newPointType = ref<PointType | null>(null)
const newPointQuantity = ref<number>(1)
const newPointNote = ref('')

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
  showAddPointModal.value = true
}

function handleAddPoint(): void {
  if (!project.value || !newPointRoomId.value || !newPointType.value) return
  store.addPoint(
    project.value.id,
    newPointRoomId.value,
    newPointType.value,
    newPointQuantity.value,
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

/* ---------- Синхронизация сметы ---------- */
function syncEstimate(): void {
  if (!project.value) return
  const newItems = buildEstimateFromPoints(project.value)
  // Заменяем items целиком: ручные остаются, planner-позиции пересчитаны
  store.replaceItems(project.value.id, newItems)
}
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
  &__rooms {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-m);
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
    width: 100px;
    flex-shrink: 0;
  }
  &__actions {
    display: flex;
    gap: var(--spacing-xxs);
    flex-shrink: 0;
  }
}

.point-modal {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-m);
}
</style>
