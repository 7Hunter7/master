<template>
  <div v-if="visible" class="modal-overlay flex-center" @click.self="handleOverlayClick">
    <div
      class="modal-content"
      :class="modalClasses"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
    >
      <div v-if="showHeader" class="modal-header flex-center">
        <h2 class="modal-title text-gradient">{{ title }}</h2>
        <UniversalButton
          v-if="closable"
          variant="ghost"
          minimal
          rounded
          left-icon="/icons/close.svg"
          @click="closeModal"
          :aria-label="closeLabel"
        />
      </div>

      <div class="modal-body" :class="bodyClasses">
        <slot :close="closeModal" :confirm="confirmModal">
          <p v-if="description" class="modal-description">{{ description }}</p>
        </slot>
      </div>

      <div v-if="showActions || $slots.actions" class="modal-actions">
        <slot name="actions">
          <UniversalButton
            v-if="showCancel"
            class="action-button"
            variant="secondary"
            :size="actionsSize"
            @click="closeModal"
            :disabled="isLoading"
            left-icon="/icons/undo.svg"
          >
            {{ cancelText }}
          </UniversalButton>
          <UniversalButton
            class="action-button"
            variant="primary"
            :size="actionsSize"
            @click="confirmModal"
            :is-loading="isLoading"
            :disabled="isConfirmDisabled"
            left-icon="/icons/apply.svg"
          >
            {{ confirmText }}
          </UniversalButton>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'

/**
 * UniversalModal — универсальное модальное окно.
 *
 * @example
 * <UniversalModal
 *   :visible="showModal"
 *   title="Заголовок"
 *   @confirm="handleConfirm"
 *   @close="showModal = false"
 * />
 */

type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'
type ActionSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    visible?: boolean
    title?: string
    description?: string
    size?: ModalSize
    maxWidth?: string
    height?: string
    closable?: boolean
    closeOnOverlay?: boolean
    closeOnEscape?: boolean
    showHeader?: boolean
    showActions?: boolean
    showCancel?: boolean
    confirmText?: string
    cancelText?: string
    closeLabel?: string
    actionsSize?: ActionSize
    isLoading?: boolean
    isConfirmDisabled?: boolean
    disabled?: boolean
    noPadding?: boolean
    scrollable?: boolean
    centered?: boolean
  }>(),
  {
    visible: false,
    title: '',
    description: '',
    size: 'md',
    maxWidth: '',
    height: 'auto',
    closable: true,
    closeOnOverlay: true,
    closeOnEscape: true,
    showHeader: true,
    showActions: true,
    showCancel: true,
    confirmText: 'Подтвердить',
    cancelText: 'Отмена',
    closeLabel: 'Закрыть модальное окно',
    actionsSize: 'md',
    isLoading: false,
    isConfirmDisabled: false,
    disabled: false,
    noPadding: false,
    scrollable: false,
    centered: true,
  },
)

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'close'): void
  (e: 'update:visible', value: boolean): void
}>()

const touchStartY = ref<number>(0)

const modalClasses = computed(() => [
  `size-${props.size}`,
  {
    'no-header': !props.showHeader,
    'no-actions': !props.showActions,
    'no-padding': props.noPadding,
    'is-centered': props.centered,
  },
])

const bodyClasses = computed(() => ({
  'is-scrollable': props.scrollable,
  'no-padding': props.noPadding,
}))

function confirmModal(): void {
  if (!props.isConfirmDisabled && !props.isLoading) {
    emit('confirm')
  }
}

function closeModal(): void {
  if (props.closable && !props.isLoading) {
    emit('close')
    emit('update:visible', false)
  }
}

function handleOverlayClick(): void {
  if (props.closeOnOverlay && props.closable && !props.isLoading) {
    closeModal()
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && props.showActions) {
    confirmModal()
  } else if (event.key === 'Escape' && props.closeOnEscape && props.closable) {
    closeModal()
  }
}

function lockBodyScroll(): void {
  document.body.classList.add('modal-open')
}

function unlockBodyScroll(): void {
  document.body.classList.remove('modal-open')
}

function handleTouchStart(event: TouchEvent): void {
  touchStartY.value = event.touches[0]?.clientY ?? 0
}

/**
 * Закрытие свайпом вниз — только если скролл в самом верху.
 * Иначе длинный список внутри модалки будет закрывать её при скролле.
 */
function handleTouchMove(event: TouchEvent): void {
  const content = event.currentTarget as HTMLElement | null
  const atTop = !content || content.scrollTop <= 0
  const deltaY = (event.touches[0]?.clientY ?? 0) - touchStartY.value
  if (atTop && deltaY > 100) {
    closeModal()
  }
}

watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) {
      if (props.closeOnEscape) {
        document.addEventListener('keydown', handleKeydown)
      }
      lockBodyScroll()
    } else {
      document.removeEventListener('keydown', handleKeydown)
      unlockBodyScroll()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  unlockBodyScroll()
})
</script>

<style scoped lang="scss">
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: var(--colorBackgroundModal);
  z-index: var(--z-banner);
  padding: var(--spacing-m);
  backdrop-filter: blur(4px);
  animation: fade var(--transitionMedium) ease-out;
  overflow-y: auto;
  .modal-content {
    background: var(--colorBackgroundPrimary);
    border-radius: var(--borderRadiusDefault);
    box-shadow: var(--boxShadowStrong);
    width: 100%;
    max-width: 480px;
    max-height: 90vh;
    min-height: 300px;
    height: v-bind(height);
    display: flex;
    flex-direction: column;
    animation: modalSlideIn var(--transitionMedium) ease-out;
    border: var(--borderDefault);
    overflow: visible;
    /* Скруглённые углы сохраняются через border-radius на header/actions */
    .modal-header {
      border-radius: var(--borderRadiusDefault) var(--borderRadiusDefault) 0 0;
    }
    .modal-actions {
      border-radius: 0 0 var(--borderRadiusDefault) var(--borderRadiusDefault);
    }
    &.size-sm {
      max-width: 400px;
    }
    &.size-md {
      max-width: 480px;
    }
    &.size-lg {
      max-width: 560px;
    }
    &.size-xl {
      max-width: 720px;
    }
    &.size-full {
      max-width: 95vw;
      width: 95vw;
    }
    &.no-header .modal-body {
      padding-top: var(--spacing-xl);
    }
    &.no-actions .modal-body {
      padding-bottom: var(--spacing-xl);
    }
    &.no-padding .modal-body {
      padding: 0;
    }
    &.is-centered {
      align-self: center;
    }
  }
  .modal-header {
    flex-shrink: 0;
    justify-content: space-between;
    padding: var(--spacing-l);
    border-bottom: var(--borderDefault);
    .modal-title {
      margin: 0;
      font-family: var(--fontFamilyHeading);
      font-size: var(--subtitleFontSize);
      font-weight: var(--titleFontWeight);
      letter-spacing: 0.01em;
      line-height: 1.3;
      text-align: center;
      flex: 1;
    }
  }
  .modal-body {
    padding: var(--spacing-l);
    flex: 1;
    display: flex;
    flex-direction: column;
    max-height: calc(90vh - 200px);
    overflow-y: auto;
    &.is-scrollable {
      overflow-y: auto;
    }
    &.no-padding {
      padding: 0;
    }
    .modal-description {
      font-family: var(--fontFamilyBody);
      color: var(--colorTextSecondary);
      font-size: var(--defaultFontSize);
      line-height: 1.5;
      margin-bottom: var(--spacing-m);
      text-align: center;
    }
  }
  .modal-actions {
    display: flex;
    gap: var(--spacing-m);
    justify-content: flex-end;
    padding: var(--spacing-l);
    border-top: var(--borderDefault);
    flex-shrink: 0;
    .action-button {
      min-width: 120px;
      &:only-child {
        width: 100%;
      }
    }
  }
}
@media (max-width: 768px) {
  .modal-overlay {
    padding: var(--spacing-s);
    align-items: flex-end;
    .modal-content {
      &.size-full {
        max-width: 100vw;
        width: 100vw;
        border-radius: 0;
        height: 100vh;
        max-height: 100vh;
      }
      .modal-header {
        padding: var(--spacing-m);
      }
      .modal-body {
        padding: var(--spacing-m);
      }
    }
  }
}
@media (max-width: 480px) {
  .modal-overlay {
    .modal-content {
      position: absolute;
      bottom: 0;
      max-height: 85vh;
      border-radius: var(--borderRadiusDefault) var(--borderRadiusDefault) 0 0;
      .modal-header {
        width: 100%;
        padding: var(--spacing-s);
        .modal-title {
          max-width: 90%;
        }
      }
      .modal-body {
        padding: var(--spacing-s);
      }
      .modal-actions {
        flex-direction: column;
        padding: var(--spacing-s);
        gap: var(--spacing-s);
        .action-button {
          min-width: auto;
          width: 100%;
        }
      }
    }
  }
}
[data-theme='dark'] {
  .modal-overlay .modal-content {
    background: var(--colorBackgroundSecondary);
  }
}

// Блокировка скролла body при открытом модальном окне
body.modal-open {
  overflow: hidden;
}
</style>
