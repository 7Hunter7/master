<template>
  <transition :name="`${prefixCls}-fade`">
    <div
      v-if="visible"
      ref="modal"
      :class="[`${prefixCls}-img-modal`, `${prefixCls}-modal`]"
      @click.self="onMaskClick"
      @wheel="onWheel"
    >
      <transition :name="`${prefixCls}-fade`" mode="out-in">
        <div
          :class="[
            `${prefixCls}-img-wrapper`,
            { 'picture-backing': pictureBacking },
          ]"
          :style="imgWrapperStyle"
          @dblclick="handleDblClick"
          @mousedown="handleMouseDown($event)"
          @mouseup="handleMouseUp($event)"
          @mousemove="handleMouseMove($event)"
          @dragstart="handleDragStart($event)"
          @touchstart="handleTouchStart($event)"
          @touchmove="handleTouchMove($event)"
          @touchend="handleTouchEnd($event)"
        >
          <UniversalLoader
            v-if="loading || loadError"
            size="md"
            :text="loadError ? 'Ошибка загрузки' : 'Загрузка'"
            :centered="false"
            inline
          />
          <img
            v-if="imgList.length"
            ref="realImg"
            :class="`${prefixCls}-img`"
            :src="visibleImgSrc"
            :alt="imgAlt"
            @error="handleImgError"
            @load="handleTestImgLoad"
            draggable="false"
          />
          <slot v-else />
        </div>
      </transition>

      <div :class="`${prefixCls}-btns-wrapper`">
        <slot name="close-btn" :close="closeDialog">
          <div class="btn__close">
            <UniversalButton
              variant="ghost"
              minimal
              rounded
              left-icon="/icons/close.svg"
              aria-label="Закрыть"
              @click="closeDialog"
            />
          </div>
        </slot>
        <div class="toolbar">
          <UniversalButton
            variant="ghost"
            minimal
            rounded
            left-icon="/icons/zoom-in.svg"
            aria-label="Увеличить"
            @click="zoomIn"
          />
          <UniversalButton
            variant="ghost"
            minimal
            rounded
            left-icon="/icons/zoom-out.svg"
            aria-label="Уменьшить"
            @click="zoomOut"
          />
          <UniversalButton
            variant="ghost"
            minimal
            rounded
            left-icon="/icons/refresh.svg"
            aria-label="Сбросить"
            @click="resize"
          />
          <UniversalButton
            variant="ghost"
            minimal
            rounded
            left-icon="/icons/rotate-left.svg"
            aria-label="Повернуть влево"
            @click="rotateLeft"
          />
          <UniversalButton
            variant="ghost"
            minimal
            rounded
            left-icon="/icons/rotate-right.svg"
            aria-label="Повернуть вправо"
            @click="rotateRight"
          />
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import UniversalLoader from "@/components/UI/UniversalLoader.vue";
import UniversalButton from "@/components/UI/UniversalButton.vue";
import {
  on,
  off,
  isArray,
  isObject,
  isString,
  notEmpty,
} from "@/utils/zoomUtils";

export const prefixCls = "vel";

export default {
  name: "UniversalZoom",
  components: { UniversalLoader, UniversalButton },
  props: {
    imgs: { type: [Array, String], default: () => "" },
    visible: { type: Boolean, default: false },
    index: { type: Number, default: 0 },
    escDisabled: { type: Boolean, default: false },
    moveDisabled: { type: Boolean, default: false },
    loop: { type: Boolean, default: false },
    scrollDisabled: { type: Boolean, default: true },
    maskClosable: { type: Boolean, default: true },
    pictureBacking: { type: Boolean, default: false },
  },
  emits: ["hide", "on-error", "on-index-change", "on-next", "on-prev"],
  data() {
    return {
      prefixCls,
      scale: 1,
      lastScale: 1,
      rotateDeg: 0,
      imgIndex: 0,
      top: 0,
      left: 0,
      lastX: 0,
      lastY: 0,
      isDraging: false,
      loading: false,
      loadError: false,
      isTicking: false,
      isGesturing: false,
      wheeling: false,
      lastBodyStyleOverflowY: "",
      imgBaseInfo: {
        width: 0,
        height: 0,
        maxScale: 1,
      },
      touches: [],
      rafId: 0,
    };
  },
  computed: {
    imgList() {
      if (isArray(this.imgs)) {
        return this.imgs
          .map((img) => {
            if (typeof img === "string") return { src: img };
            if (isObject(img) && isString(img.src)) return img;
            return undefined;
          })
          .filter(notEmpty);
      }
      if (isString(this.imgs)) return [{ src: this.imgs }];
      return [];
    },
    visibleImgSrc() {
      return this.imgList[this.imgIndex]?.src;
    },
    imgAlt() {
      return this.imgList[this.imgIndex]?.alt || "";
    },
    imgWrapperStyle() {
      return {
        transform: `translate(-50%, -50%) scale(${this.scale}) rotate(${this.rotateDeg}deg)`,
        top: `calc(50% + ${this.top}px)`,
        left: `calc(50% + ${this.left}px)`,
        cursor: this.moveDisabled || this.loadError ? "default" : "move",
        transition: this.isDraging || this.isGesturing ? "none" : "",
      };
    },
  },
  watch: {
    visible: {
      handler(visible) {
        if (visible) {
          this.init();
          this.$nextTick(() => {
            on(this.$refs.modal, "touchmove", (e) => e.preventDefault());
            if (this.scrollDisabled) this.disableScrolling();
          });
        } else {
          if (this.scrollDisabled) this.enableScrolling();
        }
      },
      immediate: true,
    },
    index(newIndex) {
      if (newIndex >= 0 && newIndex < this.imgList.length) {
        this.setIndex(newIndex);
      }
    },
  },
  mounted() {
    on(document, "keydown", this.handleKeyPress);
    on(window, "resize", this.handleWindowResize);
  },
  beforeUnmount() {
    off(document, "keydown", this.handleKeyPress);
    off(window, "resize", this.handleWindowResize);
    // Страховка: если компонент умирает с открытым превью — вернуть скролл
    if (this.scrollDisabled) this.enableScrolling();
  },
  methods: {
    checkMoveable(button = 0) {
      if (this.moveDisabled) return false;
      return button === 0;
    },
    handleMouseDown(e) {
      if (!this.checkMoveable(e.button)) return;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.isDraging = true;
      e.stopPropagation();
    },
    handleMouseUp(e) {
      if (!this.checkMoveable(e.button)) return;
      cancelAnimationFrame(this.rafId);
      this.isDraging = false;
      this.isTicking = false;
    },
    handleMouseMove(e) {
      if (!this.checkMoveable(e.button)) return;
      if (this.isDraging && !this.isTicking) {
        this.isTicking = true;
        this.rafId = requestAnimationFrame(() => {
          this.top = this.top - this.lastY + e.clientY;
          this.left = this.left - this.lastX + e.clientX;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
          this.isTicking = false;
        });
      }
      e.stopPropagation();
    },
    handleTouchStart(e) {
      const { touches } = e;
      if (touches.length > 1) {
        this.isGesturing = true;
        this.touches = [
          { clientX: touches[0].clientX, clientY: touches[0].clientY },
          { clientX: touches[1].clientX, clientY: touches[1].clientY },
        ];
      } else {
        this.lastX = touches[0].clientX;
        this.lastY = touches[0].clientY;
        this.isDraging = true;
      }
      e.stopPropagation();
    },
    handleTouchMove(e) {
      if (this.isTicking) return;
      const { touches } = e;
      if (this.checkMoveable() && !this.isGesturing && this.isDraging) {
        // Pan (один палец)
        this.isTicking = true;
        this.rafId = requestAnimationFrame(() => {
          if (!touches[0]) return;
          const lastX = touches[0].clientX;
          const lastY = touches[0].clientY;
          this.top = this.top - this.lastY + lastY;
          this.left = this.left - this.lastX + lastX;
          this.lastX = lastX;
          this.lastY = lastY;
          this.isTicking = false;
        });
      } else if (
        this.isGesturing &&
        this.touches.length > 1 &&
        touches.length > 1
      ) {
        // Pinch (два пальца)
        this.isTicking = true;
        this.rafId = requestAnimationFrame(() => {
          const prevDistance = this.getDistance(this.touches[0], this.touches[1]);
          const nextDistance = this.getDistance(
            { clientX: touches[0].clientX, clientY: touches[0].clientY },
            { clientX: touches[1].clientX, clientY: touches[1].clientY },
          );
          const scaleDiff = (prevDistance - nextDistance) / this.imgBaseInfo.width;
          // Обновляем снимок для следующего кадра
          this.touches = [
            { clientX: touches[0].clientX, clientY: touches[0].clientY },
            { clientX: touches[1].clientX, clientY: touches[1].clientY },
          ];
        
          const newScale = this.scale - scaleDiff * 1.3;
          if (newScale > 0.5 && newScale < this.imgBaseInfo.maxScale * 1.5) {
            this.scale = newScale;
          }
          this.isTicking = false;
        });
      }
    },
    handleTouchEnd() {
      cancelAnimationFrame(this.rafId);
      this.isDraging = false;
      this.isGesturing = false;
      this.isTicking = false;
      this.touches = [];
    },
    handleDragStart(e) {
      e.preventDefault();
    },
    onWheel(e) {
      if (
        this.loadError ||
        this.loading ||
        this.isDraging ||
        this.isGesturing ||
        this.wheeling
      )
        return;
      this.wheeling = true;
      setTimeout(() => {
        this.wheeling = false;
      }, 80);
      e.preventDefault();
      if (e.deltaY < 0) this.zoomIn();
      else this.zoomOut();
    },
    handleKeyPress(e) {
      if (!this.visible) return;
      if (!this.escDisabled && e.key === "Escape") {
        this.closeDialog();
        return;
      }
      if (e.key === "ArrowLeft") this.onPrevClick();
      if (e.key === "ArrowRight") this.onNextClick();
      if (e.key === "r" || e.key === "R") this.rotateRight();
    },
    handleWindowResize() {
      this.getImgSize();
    },
    handleTestImgLoad() {
      this.handleRealImgLoad();
      this.loading = false;
    },
    handleRealImgLoad() {
      this.getImgSize();
    },
    handleImgError(e) {
      this.loading = false;
      this.loadError = true;
      this.$emit("on-error", e);
    },
    getImgSize() {
      const imgElement = this.$refs.realImg;
      if (imgElement) {
        const { width, height, naturalWidth } = imgElement;
        this.imgBaseInfo.maxScale = naturalWidth / width;
        this.imgBaseInfo.width = width;
        this.imgBaseInfo.height = height;
      }
    },
    getDistance(p1, p2) {
      const x = p1.clientX - p2.clientX;
      const y = p1.clientY - p2.clientY;
      return Math.sqrt(x * x + y * y);
    },
    zoom(newScale) {
      if (Math.abs(1 - newScale) < 0.05) newScale = 1;
      else if (Math.abs(this.imgBaseInfo.maxScale - newScale) < 0.05)
        newScale = this.imgBaseInfo.maxScale;
      this.lastScale = this.scale;
      this.scale = newScale;
    },
    zoomIn() {
      const newScale = this.scale + 0.12;
      if (newScale < this.imgBaseInfo.maxScale * 3) this.zoom(newScale);
    },
    zoomOut() {
      const newScale = this.scale - (this.scale < 0.7 ? 0.1 : 0.12);
      if (newScale > 0.1) this.zoom(newScale);
    },
    resize() {
      this.scale = 1;
      this.rotateDeg = 0;
      this.top = 0;
      this.left = 0;
    },
    rotateRight() {
      this.rotateDeg = (this.rotateDeg + 90) % 360;
    },
    rotateLeft() {
      this.rotateDeg = (this.rotateDeg - 90) % 360;
    },
    handleDblClick() {
      if (this.scale !== this.imgBaseInfo.maxScale) {
        this.lastScale = this.scale;
        this.scale = this.imgBaseInfo.maxScale;
      } else {
        this.scale = this.lastScale;
      }
    },
    onNextClick() {
      const oldIndex = this.imgIndex;
      const newIndex = this.loop
        ? (oldIndex + 1) % this.imgList.length
        : oldIndex + 1;
      if (!this.loop && newIndex > this.imgList.length - 1) return;
      this.setIndex(newIndex, ["on-next-click", "on-next"]);
    },
    onPrevClick() {
      const oldIndex = this.imgIndex;
      let newIndex = oldIndex - 1;
      if (oldIndex === 0) {
        if (!this.loop) return;
        newIndex = this.imgList.length - 1;
      }
      this.setIndex(newIndex, ["on-prev-click", "on-prev"]);
    },
    setIndex(newIndex, actions) {
      const oldIndex = this.imgIndex;
      this.reset();
      this.imgIndex = newIndex;
      if (!this.visible || oldIndex === newIndex) return;
      if (actions) {
        if (isArray(actions)) {
          actions.forEach((action) => this.$emit(action, oldIndex, newIndex));
        } else {
          this.$emit(actions, oldIndex, newIndex);
        }
      }
      this.$emit("on-index-change", oldIndex, newIndex);
    },
    closeDialog() {
      this.$emit("hide");
    },
    onMaskClick() {
      if (this.maskClosable) this.$emit("hide");
    },
    reset() {
      this.scale = 1;
      this.rotateDeg = 0;
      this.top = 0;
      this.left = 0;
      this.isDraging = false;
      this.loading = true;
      this.loadError = false;
    },
    init() {
      this.reset();
      const length = this.imgList.length;
      if (length === 0) {
        this.imgIndex = 0;
        this.loading = false;
        return;
      }
      this.imgIndex =
        this.index >= length ? length - 1 : this.index < 0 ? 0 : this.index;
    },
    disableScrolling() {
      if (!document) return;
      this.lastBodyStyleOverflowY = document.body.style.overflowY;
      document.body.style.overflowY = "hidden";
    },
    enableScrolling() {
      if (!document) return;
      document.body.style.overflowY = this.lastBodyStyleOverflowY;
    },
  },
};
</script>

<style lang="scss" scoped>
$prefix-cls: vel;

.#{$prefix-cls}-fade-enter-active,
.#{$prefix-cls}-fade-leave-active {
  transition: var(--transitionAll);
}
.#{$prefix-cls}-fade-enter,
.#{$prefix-cls}-fade-leave-to {
  opacity: 0;
}

.#{$prefix-cls}-modal {
  z-index: calc(var(--z-banner) + 10); // поверх UniversalModal
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  margin: 0;
  background: var(--colorBackgroundModal);
  touch-action: none;
}

.#{$prefix-cls}-img-wrapper {
  user-select: none;
  margin: 0;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  transition: transform var(--animDuration) linear;
  will-change: transform, opacity;
}

.#{$prefix-cls}-img {
  user-select: none;
  max-width: calc(80vw - 128px); // 128px = 2 × padding picture-backing (64px)
  max-height: calc(80vh - 128px);
  display: block;
  position: relative;
  transition: var(--transitionTransformSlowly);
  box-shadow: rgba(0, 0, 0, 0.7) 0 5px 20px 2px;
  background-color: rgba(0, 0, 0, 0.7);
  @media (max-width: 768px) {
    max-width: calc(85vw - var(--spacing-xxl));
    max-height: calc(95vh - var(--spacing-xxl));
  }
}

.picture-backing {
  padding: var(--spacing-xxxl);
  background: var(--colorBackgroundPrimary);
  border-radius: var(--borderRadiusSmall);
  @media screen and (max-width: 768px) {
    padding: var(--spacing-xl) var(--spacing-m);
  }
  .#{$prefix-cls}-img {
    box-shadow: none;
  }
}
.toolbar {
  position: absolute;
  top: 50%;
  right: var(--spacing-xl);
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  background: rgba(0, 0, 0, 0.3);
  border-radius: var(--borderRadiusDefault);
  @media (max-width: 768px) {
    top: auto;
    right: auto;
    left: 50%;
    bottom: var(--spacing-xxl);
    transform: translateX(-50%);
    flex-direction: row;
  }
}

.#{$prefix-cls}-btns-wrapper {
  .btn__close {
    user-select: none;
    position: absolute;
    top: var(--spacing-xl);
    right: var(--spacing-xl);
    @media (max-width: 768px) {
      top: var(--spacing-m);
      right: var(--spacing-m);
    }
  }
}
</style>
