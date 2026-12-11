<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

  const props = defineProps<{
    images: string[]
    startIndex: number
    authorName: string
  }>()

  const emit = defineEmits<{
    close: []
  }>()

  const currentIndex = ref(props.startIndex)

  const currentImage = computed(() => {
    return props.images[currentIndex.value] || ''
  })

  function previousImage() {
    if (props.images.length <= 1) {
      return
    }

    currentIndex.value = currentIndex.value === 0 ? props.images.length - 1 : currentIndex.value - 1
  }

  function nextImage() {
    if (props.images.length <= 1) {
      return
    }

    currentIndex.value = currentIndex.value === props.images.length - 1 ? 0 : currentIndex.value + 1
  }

  function handleKeyboard(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      emit('close')
    }

    if (event.key === 'ArrowLeft') {
      previousImage()
    }

    if (event.key === 'ArrowRight') {
      nextImage()
    }
  }

  onMounted(() => {
    document.body.style.overflow = 'hidden'

    window.addEventListener('keydown', handleKeyboard)
  })

  onBeforeUnmount(() => {
    document.body.style.overflow = ''

    window.removeEventListener('keydown', handleKeyboard)
  })
</script>

<template>
  <Teleport to="body">
    <div class="viewer-backdrop" @mousedown.self="emit('close')">
      <div class="viewer-top">
        <span> {{ currentIndex + 1 }} / {{ props.images.length }} </span>

        <button type="button" aria-label="Close image viewer" @click="emit('close')">
          <UIcon name="i-lucide-x" />
        </button>
      </div>

      <button
        v-if="props.images.length > 1"
        class="viewer-arrow viewer-arrow-left"
        type="button"
        aria-label="Previous image"
        @click="previousImage"
      >
        <UIcon name="i-lucide-chevron-left" />
      </button>

      <div class="viewer-image-wrapper">
        <img :src="currentImage" :alt="`${props.authorName} post image ${currentIndex + 1}`" />
      </div>

      <button
        v-if="props.images.length > 1"
        class="viewer-arrow viewer-arrow-right"
        type="button"
        aria-label="Next image"
        @click="nextImage"
      >
        <UIcon name="i-lucide-chevron-right" />
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
  .viewer-backdrop {
    position: fixed;
    inset: 0;

    z-index: 1200;

    display: flex;
    align-items: center;
    justify-content: center;

    background: rgba(0, 0, 0, 0.94);
  }

  .viewer-top {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;

    height: 70px;

    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 20px;

    padding: 0 24px;

    box-sizing: border-box;

    color: white;
  }

  .viewer-top span {
    font-size: 14px;
  }

  .viewer-top button,
  .viewer-arrow {
    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;

    color: white;

    cursor: pointer;
  }

  .viewer-top button {
    width: 42px;
    height: 42px;

    border-radius: 50%;

    background: rgba(255, 255, 255, 0.12);

    font-size: 25px;
  }

  .viewer-image-wrapper {
    width: calc(100vw - 170px);
    height: calc(100vh - 110px);

    display: flex;
    align-items: center;
    justify-content: center;
  }

  .viewer-image-wrapper img {
    max-width: 100%;
    max-height: 100%;

    object-fit: contain;
  }

  .viewer-arrow {
    position: absolute;
    top: 50%;

    width: 48px;
    height: 48px;

    transform: translateY(-50%);

    border-radius: 50%;

    background: rgba(255, 255, 255, 0.14);

    font-size: 30px;
  }

  .viewer-arrow:hover,
  .viewer-top button:hover {
    background: rgba(255, 255, 255, 0.24);
  }

  .viewer-arrow-left {
    left: 24px;
  }

  .viewer-arrow-right {
    right: 24px;
  }

  @media (max-width: 700px) {
    .viewer-image-wrapper {
      width: 100vw;
      height: calc(100vh - 100px);

      padding: 55px 10px 20px;

      box-sizing: border-box;
    }

    .viewer-arrow {
      width: 40px;
      height: 40px;
    }

    .viewer-arrow-left {
      left: 8px;
    }

    .viewer-arrow-right {
      right: 8px;
    }
  }
</style>
