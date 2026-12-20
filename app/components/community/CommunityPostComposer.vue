<script setup lang="ts">
  import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

  import type { CommunityCurrentUser } from '../../../shared/community'

  interface SelectedImage {
    id: string
    name: string
    dataUrl: string
  }

  const props = defineProps<{
    open: boolean
    currentUser: CommunityCurrentUser
  }>()

  const emit = defineEmits<{
    close: []
    posted: []
  }>()

  const MAX_IMAGES = 4

  const MAX_IMAGE_SIZE = 3 * 1024 * 1024

  const message = ref('')

  const selectedImages = ref<SelectedImage[]>([])

  const posting = ref(false)

  const notifyCommunity = ref(false)

  const postError = ref('')

  const composerInput = ref<HTMLTextAreaElement | null>(null)

  const fileInput = ref<HTMLInputElement | null>(null)

  const canPost = computed(() => {
    return message.value.trim().length > 0 || selectedImages.value.length > 0
  })

  const remainingImageSlots = computed(() => {
    return MAX_IMAGES - selectedImages.value.length
  })

  function initials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
  }

  function resetComposer() {
    message.value = ''

    selectedImages.value = []

    notifyCommunity.value = false

    postError.value = ''

    if (fileInput.value) {
      fileInput.value.value = ''
    }
  }

  function closeComposer() {
    if (posting.value) {
      return
    }

    resetComposer()

    emit('close')
  }

  function openPhotoPicker() {
    if (remainingImageSlots.value <= 0) {
      postError.value = `You can attach up to ${MAX_IMAGES} images per post.`

      return
    }

    fileInput.value?.click()
  }

  function removeImage(imageId: string) {
    selectedImages.value = selectedImages.value.filter((image) => image.id !== imageId)

    postError.value = ''
  }

  function readImage(file: File): Promise<SelectedImage> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()

      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('Unable to read image.'))

          return
        }

        resolve({
          id: crypto.randomUUID(),

          name: file.name,

          dataUrl: reader.result,
        })
      }

      reader.onerror = () => {
        reject(new Error('Unable to read image.'))
      }

      reader.readAsDataURL(file)
    })
  }

  async function handleImageSelection(event: Event) {
    postError.value = ''

    const input = event.target as HTMLInputElement

    const files = Array.from(input.files || [])

    input.value = ''

    if (files.length === 0) {
      return
    }

    const available = remainingImageSlots.value

    if (available <= 0) {
      postError.value = `You can attach up to ${MAX_IMAGES} images per post.`

      return
    }

    const filesToAdd = files.slice(0, available)

    if (files.length > available) {
      postError.value = `Only ${MAX_IMAGES} images can be attached to one post.`
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    for (const file of filesToAdd) {
      if (!allowedTypes.includes(file.type)) {
        postError.value = 'Photos must be JPG, PNG, or WebP.'

        continue
      }

      if (file.size > MAX_IMAGE_SIZE) {
        postError.value = 'Each photo must be smaller than 3 MB.'

        continue
      }

      try {
        selectedImages.value.push(await readImage(file))
      } catch {
        postError.value = 'One of the selected photos could not be loaded.'
      }
    }
  }

  async function createPost() {
    if (!canPost.value || posting.value) {
      return
    }

    posting.value = true

    postError.value = ''

    try {
      await $fetch('/api/posts', {
        method: 'POST',

        body: {
          message: message.value,

          images: selectedImages.value.map((image) => image.dataUrl),

          notifyCommunity: notifyCommunity.value,
        },
      })

      if (notifyCommunity.value && import.meta.client) {
        window.dispatchEvent(new CustomEvent('notifications-updated'))
      }

      resetComposer()

      emit('close')

      emit('posted')
    } catch (error: unknown) {
      const requestError = error as
        | {
            data?: { statusMessage?: string }
            statusMessage?: string
          }
        | null
        | undefined

      postError.value =
        requestError?.data?.statusMessage ||
        requestError?.statusMessage ||
        'Unable to create your post. Please try again.'
    } finally {
      posting.value = false
    }
  }

  function handleEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && props.open) {
      closeComposer()
    }
  }

  watch(
    () => props.open,

    async (open) => {
      if (!import.meta.client) {
        return
      }

      document.body.style.overflow = open ? 'hidden' : ''

      if (open) {
        await nextTick()

        composerInput.value?.focus()
      }
    }
  )

  if (import.meta.client) {
    window.addEventListener('keydown', handleEscape)
  }

  onBeforeUnmount(() => {
    if (!import.meta.client) {
      return
    }

    window.removeEventListener('keydown', handleEscape)

    document.body.style.overflow = ''
  })
</script>

<template>
  <Teleport to="body">
    <div v-if="props.open" class="modal-backdrop" @mousedown.self="closeComposer">
      <section
        class="composer-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-post-title"
      >
        <header class="modal-header">
          <h2 id="create-post-title">Create a post</h2>

          <button
            class="close-button"
            type="button"
            aria-label="Close create post"
            @click="closeComposer"
          >
            <UIcon name="i-lucide-x" />
          </button>
        </header>

        <div class="modal-divider" />

        <div class="composer-content">
          <div class="current-user">
            <div class="composer-avatar">
              <img
                v-if="props.currentUser.image"
                :src="props.currentUser.image"
                :alt="`${props.currentUser.name} profile picture`"
              />

              <span v-else>
                {{ initials(props.currentUser.name) }}
              </span>
            </div>

            <div>
              <strong>
                {{ props.currentUser.name }}
              </strong>

              <span> Post to the EPICS community </span>
            </div>
          </div>

          <textarea
            ref="composerInput"
            v-model="message"
            class="composer-textarea"
            maxlength="5000"
            placeholder="What do you want to talk about?"
          />

          <div
            v-if="selectedImages.length"
            class="selected-images"
            :class="`selected-count-${selectedImages.length}`"
          >
            <div v-for="image in selectedImages" :key="image.id" class="selected-image">
              <img :src="image.dataUrl" :alt="image.name" />

              <button
                class="remove-image"
                type="button"
                aria-label="Remove photo"
                @click="removeImage(image.id)"
              >
                <UIcon name="i-lucide-x" />
              </button>
            </div>
          </div>

          <label class="announcement-option">
            <input v-model="notifyCommunity" class="announcement-checkbox" type="checkbox" />

            <span class="announcement-control">
              <span class="announcement-check">
                <UIcon name="i-lucide-check" />
              </span>

              <span class="announcement-copy">
                <strong>Notify EPICS community</strong>

                <span> Send this post as an announcement to subscribed users. </span>
              </span>
            </span>
          </label>

          <p v-if="postError" class="post-error">
            {{ postError }}
          </p>
        </div>

        <footer class="composer-footer">
          <div class="composer-tools">
            <input
              ref="fileInput"
              class="hidden-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              @change="handleImageSelection"
            />

            <button
              class="tool-button"
              type="button"
              :disabled="remainingImageSlots === 0"
              @click="openPhotoPicker"
            >
              <UIcon name="i-lucide-image" />

              Photo
            </button>

            <span v-if="selectedImages.length" class="photo-count">
              {{ selectedImages.length }}/{{ MAX_IMAGES }}
            </span>
          </div>

          <button
            class="submit-post-button"
            type="button"
            :disabled="!canPost || posting"
            @click="createPost"
          >
            {{ posting ? 'Posting...' : 'Post' }}
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
  .modal-backdrop {
    position: fixed;
    inset: 0;

    z-index: 1000;

    display: flex;
    align-items: flex-start;
    justify-content: center;

    padding: 80px 20px 40px;

    overflow-y: auto;

    background: rgba(0, 0, 0, 0.55);
  }

  .composer-modal {
    width: 100%;
    max-width: 650px;

    overflow: hidden;

    background: white;

    border-radius: 12px;

    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.25);
  }

  .modal-header {
    min-height: 62px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    padding: 0 20px;
  }

  .modal-header h2 {
    margin: 0;

    font-size: 20px;
  }

  .close-button {
    width: 38px;
    height: 38px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #444;

    font-size: 23px;

    cursor: pointer;
  }

  .close-button:hover {
    background: #f1f1f1;
  }

  .modal-divider {
    height: 1px;

    background: #ddd;
  }

  .composer-content {
    padding: 18px 20px 0;
  }

  .current-user {
    display: flex;
    align-items: center;
    gap: 11px;
  }

  .composer-avatar {
    width: 48px;
    height: 48px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex: 0 0 48px;

    overflow: hidden;

    border-radius: 50%;

    background: #154734;

    color: white;

    font-size: 14px;
    font-weight: 750;
  }

  .composer-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .current-user > div:last-child {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .current-user span {
    color: #777;

    font-size: 12px;
  }

  .composer-textarea {
    width: 100%;
    min-height: 180px;

    box-sizing: border-box;

    margin-top: 18px;

    resize: none;

    border: 0;
    outline: none;

    color: #222;
    background: transparent;

    font: inherit;
    font-size: 18px;
    line-height: 1.5;
  }

  .composer-textarea::placeholder {
    color: #777;
  }

  .selected-images {
    display: grid;

    gap: 5px;

    margin: 5px 0 17px;
  }

  .selected-image {
    position: relative;

    overflow: hidden;

    border-radius: 8px;

    background: #eee;
  }

  .selected-image img {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: cover;
  }

  .selected-count-1 {
    grid-template-columns: 1fr;
  }

  .selected-count-1 .selected-image {
    max-height: 400px;
  }

  .selected-count-1 .selected-image img {
    max-height: 400px;

    object-fit: contain;
  }

  .selected-count-2,
  .selected-count-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .selected-count-2 .selected-image {
    height: 280px;
  }

  .selected-count-3 {
    grid-template-columns: 1.3fr 1fr;
    grid-template-rows: 150px 150px;
  }

  .selected-count-3 .selected-image:first-child {
    grid-row: 1 / 3;
  }

  .selected-count-4 .selected-image {
    height: 210px;
  }

  .remove-image {
    position: absolute;
    top: 8px;
    right: 8px;

    width: 31px;
    height: 31px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;
    border-radius: 50%;

    background: rgba(20, 20, 20, 0.82);

    color: white;

    cursor: pointer;
  }

  .announcement-option {
    display: block;

    margin: 10px 0 18px;

    cursor: pointer;
  }

  .announcement-checkbox {
    position: absolute;

    width: 1px;
    height: 1px;

    overflow: hidden;

    opacity: 0;
    pointer-events: none;
  }

  .announcement-control {
    display: flex;
    align-items: flex-start;
    gap: 11px;

    padding: 12px 13px;

    border: 1px solid #d9e4df;
    border-radius: 10px;

    background: #f8fbf9;

    transition:
      border-color 0.18s ease,
      background 0.18s ease;
  }

  .announcement-option:hover .announcement-control {
    border-color: #b9d2c6;

    background: #f3f8f5;
  }

  .announcement-check {
    width: 20px;
    height: 20px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex: 0 0 20px;

    box-sizing: border-box;

    border: 2px solid #7f9c8f;
    border-radius: 5px;

    background: white;

    color: white;

    font-size: 14px;

    transition:
      background 0.18s ease,
      border-color 0.18s ease;
  }

  .announcement-checkbox:checked + .announcement-control {
    border-color: #9bc3af;

    background: #eef7f2;
  }

  .announcement-checkbox:checked + .announcement-control .announcement-check {
    border-color: #154734;

    background: #154734;
  }

  .announcement-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .announcement-copy strong {
    color: #222;

    font-size: 13px;
    font-weight: 700;
  }

  .announcement-copy span {
    color: #6d6d6d;

    font-size: 12px;
    line-height: 1.35;
  }

  .post-error {
    color: #b42318;

    font-size: 13px;
  }

  .composer-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;

    padding: 14px 20px 17px;

    border-top: 1px solid #eee;
  }

  .composer-tools {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .hidden-input {
    display: none;
  }

  .tool-button {
    display: flex;
    align-items: center;
    gap: 7px;

    padding: 8px 11px;

    border: 0;
    border-radius: 8px;

    background: transparent;

    color: #154734;

    font: inherit;
    font-weight: 650;

    cursor: pointer;
  }

  .photo-count {
    color: #777;

    font-size: 12px;
  }

  .submit-post-button {
    padding: 9px 20px;

    border: 0;
    border-radius: 999px;

    background: #154734;

    color: white;

    font: inherit;
    font-weight: 700;

    cursor: pointer;
  }

  .submit-post-button:disabled,
  .tool-button:disabled {
    opacity: 0.4;

    cursor: not-allowed;
  }
</style>
