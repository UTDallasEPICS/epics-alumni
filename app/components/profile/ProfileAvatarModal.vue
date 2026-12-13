<script setup lang="ts">
  const props = defineProps<{
    name: string
    imageUrl?: string | null
  }>()

  const emit = defineEmits<{
    close: []
  }>()

  const initials = computed(() => {
    return props.name
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()
  })

  let originalBodyOverflow = ''
  let originalBodyPaddingRight = ''

  onMounted(() => {
    originalBodyOverflow = document.body.style.overflow
    originalBodyPaddingRight = document.body.style.paddingRight

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`
    }

    document.body.style.overflow = 'hidden'
  })

  onBeforeUnmount(() => {
    document.body.style.overflow = originalBodyOverflow
    document.body.style.paddingRight = originalBodyPaddingRight
  })
</script>

<template>
  <div class="avatar-preview-backdrop" @click.self="emit('close')">
    <section
      class="avatar-preview-modal"
      role="dialog"
      aria-modal="true"
      :aria-label="`${name}'s profile photo`"
    >
      <button
        type="button"
        class="close-button"
        aria-label="Close profile photo"
        @click="emit('close')"
      >
        ×
      </button>

      <div class="avatar-preview-content">
        <div class="large-avatar">
          <img v-if="imageUrl" :src="imageUrl" :alt="`${name}'s profile picture`" />

          <span v-else>
            {{ initials || '?' }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
  .avatar-preview-backdrop {
    position: fixed;
    z-index: 2000;

    display: grid;

    inset: 0;

    place-items: center;

    padding: 24px;

    background: rgb(0 0 0 / 72%);
  }

  .avatar-preview-modal {
    position: relative;

    display: grid;

    width: min(760px, calc(100vw - 48px));
    min-height: 500px;

    place-items: center;

    padding: 56px;

    border-radius: 14px;

    background: #171d1a;

    box-shadow: 0 28px 90px rgb(0 0 0 / 40%);
  }

  .close-button {
    position: absolute;

    top: 18px;
    right: 18px;

    display: grid;

    width: 38px;
    height: 38px;

    place-items: center;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #ffffff;

    cursor: pointer;

    font-size: 30px;
    line-height: 1;
  }

  .close-button:hover {
    background: rgb(255 255 255 / 10%);
  }

  .avatar-preview-content {
    display: grid;

    width: 100%;

    place-items: center;
  }

  .large-avatar {
    display: grid;

    width: min(390px, 65vw);
    aspect-ratio: 1;

    place-items: center;

    overflow: hidden;

    border-radius: 50%;

    background: #dfe4e1;

    color: #17211d;

    font-size: clamp(4rem, 9vw, 7rem);
    font-weight: 700;
  }

  .large-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  @media (max-width: 760px) {
    .avatar-preview-backdrop {
      padding: 14px;
    }

    .avatar-preview-modal {
      width: calc(100vw - 28px);
      min-height: 420px;

      padding: 48px 24px 36px;
    }

    .large-avatar {
      width: min(320px, 74vw);
    }
  }

  @media (max-width: 420px) {
    .avatar-preview-modal {
      min-height: 360px;
    }

    .large-avatar {
      width: min(280px, 76vw);
    }
  }
</style>
