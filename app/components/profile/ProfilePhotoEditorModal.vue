<script setup lang="ts">
  import { Cropper, CircleStencil } from 'vue-advanced-cropper'
  import 'vue-advanced-cropper/dist/style.css'

  type CropCoordinates = {
    left: number
    top: number
    width: number
    height: number
  }

  type ImageSize = {
    width: number
    height: number
  }

  const props = defineProps<{
    currentImageUrl?: string | null
  }>()

  type PhotoSavePayload = {
    avatar: File
    original: File | null
  }

  const emit = defineEmits<{
    close: []
    save: [payload: PhotoSavePayload]
    remove: []
  }>()

  const cropper = ref<InstanceType<typeof Cropper> | null>(null)

  const libraryInput = ref<HTMLInputElement | null>(null)

  const cameraInput = ref<HTMLInputElement | null>(null)

  const sourceImage = ref(props.currentImageUrl || '')

  const removeConfirmationOpen = ref(false)

  /*
   * This stays null when the editor is opened from an already-saved
   * original image URL. It becomes a File only when the user chooses
   * a brand-new source photo during this editing session.
   */
  const selectedOriginalFile = ref<File | null>(null)

  const zoomLevel = ref(1)
  const rotationLevel = ref(0)

  const baselineCoordinates = ref<CropCoordinates | null>(null)

  const MIN_ZOOM = 1
  const MAX_ZOOM = 3
  const ZOOM_STEP = 0.1

  const MIN_ROTATION = -45
  const MAX_ROTATION = 45
  const ROTATION_STEP = 1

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

  function getDefaultSize({ imageSize }: { imageSize: ImageSize }) {
    const size = Math.min(imageSize.width, imageSize.height)

    return {
      width: size,
      height: size,
    }
  }

  function openPhotoLibrary() {
    libraryInput.value?.click()
  }

  function openCamera() {
    cameraInput.value?.click()
  }

  function loadSelectedImage(event: Event) {
    const input = event.target as HTMLInputElement

    const file = input.files?.[0]

    if (!file) {
      return
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      input.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      input.value = ''
      return
    }

    selectedOriginalFile.value = file

    const reader = new FileReader()

    reader.onload = (readerEvent) => {
      sourceImage.value = readerEvent.target?.result as string

      zoomLevel.value = 1
      rotationLevel.value = 0
      baselineCoordinates.value = null
    }

    reader.readAsDataURL(file)

    input.value = ''
  }

  function captureBaseline() {
    if (!cropper.value) {
      return
    }

    const result = cropper.value.getResult()

    if (!result.coordinates) {
      return
    }

    baselineCoordinates.value = {
      left: result.coordinates.left,
      top: result.coordinates.top,
      width: result.coordinates.width,
      height: result.coordinates.height,
    }

    zoomLevel.value = 1
  }

  function handleCropperReady() {
    nextTick(() => {
      if (!cropper.value) {
        return
      }

      cropper.value.reset()

      rotationLevel.value = 0

      nextTick(() => {
        captureBaseline()
      })
    })
  }

  function clamp(value: number, minimum: number, maximum: number) {
    return Math.min(maximum, Math.max(minimum, value))
  }

  function setZoom(nextZoom: number) {
    if (!cropper.value || !baselineCoordinates.value) {
      return
    }

    const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)

    const current = cropper.value.getResult().coordinates

    if (!current) {
      return
    }

    const base = baselineCoordinates.value

    const requestedWidth = base.width / zoom

    const requestedHeight = base.height / zoom

    const centerX = current.left + current.width / 2

    const centerY = current.top + current.height / 2

    cropper.value.setCoordinates([
      () => ({
        width: requestedWidth,
        height: requestedHeight,
      }),

      ({ coordinates, imageSize }: { coordinates: CropCoordinates; imageSize: ImageSize }) => {
        const maximumLeft = Math.max(0, imageSize.width - coordinates.width)

        const maximumTop = Math.max(0, imageSize.height - coordinates.height)

        return {
          left: clamp(centerX - coordinates.width / 2, 0, maximumLeft),

          top: clamp(centerY - coordinates.height / 2, 0, maximumTop),
        }
      },
    ])

    zoomLevel.value = zoom
  }

  function handleZoomInput(event: Event) {
    const input = event.target as HTMLInputElement

    setZoom(Number(input.value))
  }

  function zoomOut() {
    setZoom(Number(Math.max(MIN_ZOOM, zoomLevel.value - ZOOM_STEP).toFixed(1)))
  }

  function zoomIn() {
    setZoom(Number(Math.min(MAX_ZOOM, zoomLevel.value + ZOOM_STEP).toFixed(1)))
  }

  function setRotation(nextRotation: number) {
    if (!cropper.value) {
      return
    }

    const rotation = clamp(nextRotation, MIN_ROTATION, MAX_ROTATION)

    const difference = rotation - rotationLevel.value

    if (difference === 0) {
      return
    }

    cropper.value.rotate(difference)

    rotationLevel.value = rotation
  }

  function handleRotationInput(event: Event) {
    const input = event.target as HTMLInputElement

    setRotation(Number(input.value))
  }

  function rotateLeft90() {
    if (!cropper.value) {
      return
    }

    cropper.value.rotate(-90)

    rotationLevel.value = 0

    nextTick(() => {
      captureBaseline()
    })
  }

  function rotateRight90() {
    if (!cropper.value) {
      return
    }

    cropper.value.rotate(90)

    rotationLevel.value = 0

    nextTick(() => {
      captureBaseline()
    })
  }

  function flipHorizontal() {
    cropper.value?.flip(true, false)
  }

  function flipVertical() {
    cropper.value?.flip(false, true)
  }

  function requestRemovePhoto() {
    removeConfirmationOpen.value = true
  }

  function cancelRemovePhoto() {
    removeConfirmationOpen.value = false
  }

  function confirmRemovePhoto() {
    removeConfirmationOpen.value = false
    emit('remove')
  }

  function saveChanges() {
    if (!cropper.value) {
      return
    }

    const result = cropper.value.getResult()

    if (!result.canvas) {
      return
    }

    result.canvas.toBlob(
      (blob) => {
        if (!blob) {
          return
        }

        const avatar = new File([blob], 'profile-picture.jpg', {
          type: 'image/jpeg',
        })

        emit('save', {
          avatar,
          original: selectedOriginalFile.value,
        })
      },
      'image/jpeg',
      0.92
    )
  }
</script>

<template>
  <div class="photo-editor-backdrop" @click.self="emit('close')" @wheel.stop>
    <section
      class="photo-editor-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile photo"
      @wheel.stop
    >
      <header class="photo-editor-header">
        <h2>Edit image</h2>

        <button
          type="button"
          class="close-button"
          aria-label="Close image editor"
          @click="emit('close')"
        >
          ×
        </button>
      </header>

      <div class="photo-editor-body">
        <div class="crop-area">
          <Cropper
            v-if="sourceImage"
            :key="sourceImage"
            ref="cropper"
            class="cropper"
            :src="sourceImage"
            :stencil-component="CircleStencil"
            :stencil-size="{
              width: 380,
              height: 380,
            }"
            :default-size="getDefaultSize"
            background-class="photo-cropper-background"
            foreground-class="photo-cropper-foreground"
            image-class="photo-cropper-image"
            :stencil-props="{
              movable: false,
              resizable: false,
              handlers: {},
              lines: {},
            }"
            :resize-image="{
              touch: true,
              wheel: false,
              adjustStencil: false,
            }"
            :move-image="{
              touch: true,
              mouse: true,
            }"
            :canvas="{
              width: 800,
              height: 800,
            }"
            image-restriction="stencil"
            :transitions="false"
            @ready="handleCropperReady"
          />

          <div v-else class="empty-photo-state">
            <span class="material-symbols-outlined"> account_circle </span>

            <p>Choose a profile photo to begin.</p>

            <button type="button" class="desktop-primary-button" @click="openPhotoLibrary">
              Choose image
            </button>

            <div class="mobile-photo-actions">
              <button type="button" class="mobile-photo-button" @click="openPhotoLibrary">
                <span class="material-symbols-outlined"> photo_library </span>

                Photo Library
              </button>

              <button type="button" class="mobile-photo-button" @click="openCamera">
                <span class="material-symbols-outlined"> photo_camera </span>

                Take Photo
              </button>
            </div>
          </div>

          <input
            ref="libraryInput"
            class="hidden-input"
            type="file"
            accept="image/*"
            @change="loadSelectedImage"
          />

          <input
            ref="cameraInput"
            class="hidden-input"
            type="file"
            accept="image/*"
            capture="user"
            @change="loadSelectedImage"
          />
        </div>

        <aside class="editor-controls">
          <div class="control-tabs">
            <span class="active-tab"> Crop </span>

            <button
              v-if="props.currentImageUrl"
              type="button"
              class="remove-photo-button"
              @click="requestRemovePhoto"
            >
              <span class="material-symbols-outlined">delete</span>
              Remove photo
            </button>
          </div>

          <div class="quick-controls">
            <button type="button" title="Rotate 90 degrees left" @click="rotateLeft90">
              <span class="material-symbols-outlined"> rotate_left </span>
            </button>

            <button type="button" title="Rotate 90 degrees right" @click="rotateRight90">
              <span class="material-symbols-outlined"> rotate_right </span>
            </button>

            <button type="button" title="Flip horizontally" @click="flipHorizontal">
              <span class="material-symbols-outlined"> flip </span>
            </button>

            <button type="button" title="Flip vertically" @click="flipVertical">
              <span class="material-symbols-outlined"> flip_camera_android </span>
            </button>
          </div>

          <div class="control-group">
            <div class="control-heading">
              <label for="photo-zoom"> Zoom </label>

              <span class="control-value">
                {{ zoomLevel.toFixed(1) }}
              </span>
            </div>

            <div class="zoom-controls">
              <button
                type="button"
                class="zoom-step-button"
                :disabled="zoomLevel <= MIN_ZOOM"
                aria-label="Zoom out"
                @click="zoomOut"
              >
                −
              </button>

              <input
                id="photo-zoom"
                :value="zoomLevel"
                type="range"
                :min="MIN_ZOOM"
                :max="MAX_ZOOM"
                :step="ZOOM_STEP"
                @input="handleZoomInput"
              />

              <button
                type="button"
                class="zoom-step-button"
                :disabled="zoomLevel >= MAX_ZOOM"
                aria-label="Zoom in"
                @click="zoomIn"
              >
                +
              </button>
            </div>

            <div class="zoom-scale">
              <span>1</span>
              <span>2</span>
              <span>3</span>
            </div>
          </div>

          <div class="rotation-group">
            <div class="control-heading">
              <label for="photo-rotation"> Rotate </label>

              <span class="control-value"> {{ rotationLevel }}° </span>
            </div>

            <input
              id="photo-rotation"
              :value="rotationLevel"
              class="rotation-slider"
              type="range"
              :min="MIN_ROTATION"
              :max="MAX_ROTATION"
              :step="ROTATION_STEP"
              @input="handleRotationInput"
            />

            <div class="rotation-scale">
              <span>-45°</span>
              <span>0°</span>
              <span>45°</span>
            </div>
          </div>

          <button type="button" class="desktop-replace-button" @click="openPhotoLibrary">
            Replace image
          </button>

          <div class="mobile-replace-actions">
            <button type="button" class="mobile-photo-button" @click="openPhotoLibrary">
              <span class="material-symbols-outlined"> photo_library </span>

              Photo Library
            </button>

            <button type="button" class="mobile-photo-button" @click="openCamera">
              <span class="material-symbols-outlined"> photo_camera </span>

              Take Photo
            </button>
          </div>
        </aside>
      </div>

      <footer class="photo-editor-footer">
        <button type="button" class="secondary-button" @click="emit('close')">Cancel</button>

        <button type="button" class="save-button" :disabled="!sourceImage" @click="saveChanges">
          Save changes
        </button>
      </footer>
    </section>

    <div
      v-if="removeConfirmationOpen"
      class="remove-confirmation-backdrop"
      @click.self="cancelRemovePhoto"
    >
      <section
        class="remove-confirmation-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="remove-photo-title"
        aria-describedby="remove-photo-description"
      >
        <header class="remove-confirmation-header">
          <h3 id="remove-photo-title">Remove profile photo?</h3>

          <button
            type="button"
            class="remove-confirmation-close"
            aria-label="Close remove photo confirmation"
            @click="cancelRemovePhoto"
          >
            ×
          </button>
        </header>

        <div class="remove-confirmation-body">
          <p id="remove-photo-description">
            Your profile photo will be removed. You can add a new one at any time.
          </p>
        </div>

        <footer class="remove-confirmation-actions">
          <button type="button" class="remove-confirmation-cancel" @click="cancelRemovePhoto">
            Cancel
          </button>

          <button type="button" class="remove-confirmation-delete" @click="confirmRemovePhoto">
            Remove photo
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
  .photo-editor-backdrop {
    position: fixed;
    z-index: 2000;

    display: grid;

    inset: 0;

    place-items: center;

    padding: 20px;

    overflow: hidden;
    overscroll-behavior: none;

    background: rgb(0 0 0 / 55%);
  }

  .photo-editor-modal {
    display: flex;
    flex-direction: column;

    width: min(1120px, calc(100vw - 40px));
    height: min(610px, calc(100vh - 40px));

    max-height: calc(100vh - 40px);

    overflow: hidden;
    overscroll-behavior: contain;

    border-radius: 14px;

    background: #ffffff;

    box-shadow: 0 26px 80px rgb(0 0 0 / 28%);
  }

  .photo-editor-header {
    display: flex;
    flex: 0 0 auto;

    align-items: center;
    justify-content: space-between;

    min-height: 58px;

    padding: 12px 22px;

    border-bottom: 1px solid #e6e9e7;
  }

  .photo-editor-header h2 {
    margin: 0;

    color: #17211d;

    font-size: 21px;
    font-weight: 600;
  }

  .close-button {
    display: grid;

    width: 36px;
    height: 36px;

    place-items: center;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #17211d;

    cursor: pointer;

    font-size: 28px;
  }

  .close-button:hover {
    background: #f0f2f1;
  }

  .photo-editor-body {
    display: grid;
    flex: 1 1 auto;

    grid-template-columns:
      minmax(0, 1fr)
      310px;

    min-height: 0;

    overflow: hidden;
  }

  .crop-area {
    position: relative;

    min-width: 0;
    min-height: 0;

    overflow: hidden;

    background: #999999;
  }

  .cropper {
    width: 100%;
    height: 100%;

    background: #999999;
  }

  /*
 * One continuous gray editing stage.
 */
  :global(.photo-cropper-background) {
    background: #999999 !important;
  }

  :global(.photo-cropper-image) {
    opacity: 1 !important;
  }

  /*
 * Keep the original image visible outside
 * the circular crop, but slightly dim it.
 */
  :global(.photo-cropper-foreground) {
    background: rgb(0 0 0 / 18%) !important;
  }

  .empty-photo-state {
    display: grid;

    width: 100%;
    height: 100%;

    place-items: center;
    align-content: center;

    gap: 14px;

    padding: 24px;

    color: #ffffff;

    text-align: center;
  }

  .empty-photo-state p {
    margin: 0;
  }

  .empty-photo-state .material-symbols-outlined {
    font-size: 72px;
  }

  .hidden-input {
    display: none;
  }

  .editor-controls {
    min-width: 0;

    overflow-y: auto;
    overscroll-behavior: contain;

    padding: 20px 22px;

    border-left: 1px solid #e6e9e7;

    background: #ffffff;
  }

  .control-tabs {
    display: flex;
    align-items: center;
    justify-content: space-between;

    margin-bottom: 20px;

    border-bottom: 1px solid #dfe4e1;
  }

  .remove-photo-button {
    display: inline-flex;
    align-items: center;

    gap: 5px;

    margin-bottom: 8px;
    padding: 7px 8px;

    border: 0;
    border-radius: 7px;

    background: transparent;

    color: #b42318;

    cursor: pointer;

    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
  }

  .remove-photo-button:hover {
    background: #fef3f2;
  }

  .remove-photo-button .material-symbols-outlined {
    font-size: 18px;
  }

  .active-tab {
    display: inline-block;

    padding: 0 14px 10px;

    border-bottom: 2px solid #154734;

    color: #154734;

    font-weight: 700;
  }

  .quick-controls {
    display: flex;
    flex-wrap: wrap;

    gap: 8px;

    margin-bottom: 22px;
  }

  .quick-controls button {
    display: grid;

    width: 40px;
    height: 40px;

    place-items: center;

    padding: 0;

    border: 1px solid #d7ddda;
    border-radius: 8px;

    background: #ffffff;

    color: #26342e;

    cursor: pointer;
  }

  .quick-controls button:hover {
    background: #f2f5f3;
  }

  .control-group,
  .rotation-group {
    display: grid;

    gap: 10px;
  }

  .rotation-group {
    margin-top: 24px;
  }

  .control-heading {
    display: flex;

    align-items: center;
    justify-content: space-between;
  }

  .control-heading label {
    font-size: 14px;
    font-weight: 700;
  }

  .control-value {
    min-width: 46px;

    padding: 4px 8px;

    border-radius: 7px;

    background: #f0f2f1;

    font-size: 13px;
    font-weight: 700;

    text-align: center;
  }

  .zoom-controls {
    display: grid;

    grid-template-columns:
      34px
      minmax(0, 1fr)
      34px;

    align-items: center;

    gap: 10px;
  }

  .zoom-controls input,
  .rotation-slider {
    width: 100%;
  }

  .zoom-step-button {
    display: grid;

    width: 34px;
    height: 34px;

    place-items: center;

    padding: 0;

    border: 1px solid #d7ddda;
    border-radius: 50%;

    background: #ffffff;

    color: #154734;

    cursor: pointer;

    font-size: 22px;
    font-weight: 700;
  }

  .zoom-step-button:disabled {
    cursor: not-allowed;

    opacity: 0.35;
  }

  .zoom-scale,
  .rotation-scale {
    display: flex;

    justify-content: space-between;

    color: #7a847f;

    font-size: 11px;
  }

  .zoom-scale {
    padding-right: 44px;
    padding-left: 44px;
  }

  .desktop-replace-button,
  .desktop-primary-button,
  .mobile-photo-button,
  .secondary-button,
  .save-button {
    border: 0;
    border-radius: 9px;

    cursor: pointer;

    font-family: inherit;
    font-weight: 700;
  }

  .desktop-replace-button {
    width: 100%;

    margin-top: 26px;

    padding: 11px 14px;

    background: #edf2ef;

    color: #154734;
  }

  .desktop-primary-button {
    padding: 11px 18px;

    background: #154734;

    color: #ffffff;
  }

  .mobile-photo-actions,
  .mobile-replace-actions {
    display: none;
  }

  .photo-editor-footer {
    display: flex;
    flex: 0 0 auto;

    justify-content: flex-end;

    gap: 10px;

    min-height: 58px;

    padding: 10px 20px;

    border-top: 1px solid #e6e9e7;

    background: #ffffff;
  }

  .secondary-button,
  .save-button {
    padding: 10px 17px;
  }

  .secondary-button {
    background: #edf0ee;

    color: #26342e;
  }

  .save-button {
    background: #154734;

    color: #ffffff;
  }

  .save-button:disabled {
    cursor: not-allowed;

    opacity: 0.5;
  }

  .remove-confirmation-backdrop {
    position: fixed;
    z-index: 2100;

    display: grid;

    inset: 0;

    place-items: center;

    padding: 20px;

    background: rgb(0 0 0 / 42%);
  }

  .remove-confirmation-card {
    width: min(420px, calc(100vw - 40px));

    overflow: hidden;

    border-radius: 14px;

    background: #ffffff;

    box-shadow: 0 24px 70px rgb(0 0 0 / 32%);
  }

  .remove-confirmation-header {
    display: flex;

    align-items: center;
    justify-content: space-between;

    padding: 18px 20px;

    border-bottom: 1px solid #e6e9e7;
  }

  .remove-confirmation-header h3 {
    margin: 0;

    color: #17211d;

    font-size: 20px;
    font-weight: 700;
  }

  .remove-confirmation-close {
    display: grid;

    width: 34px;
    height: 34px;

    place-items: center;

    padding: 0;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #17211d;

    cursor: pointer;

    font-size: 26px;
    line-height: 1;
  }

  .remove-confirmation-close:hover {
    background: #f0f2f1;
  }

  .remove-confirmation-body {
    padding: 22px 20px;
  }

  .remove-confirmation-body p {
    margin: 0;

    color: #4f5b56;

    font-size: 15px;
    line-height: 1.55;
  }

  .remove-confirmation-actions {
    display: flex;

    justify-content: flex-end;

    gap: 10px;

    padding: 14px 20px;

    border-top: 1px solid #e6e9e7;
  }

  .remove-confirmation-cancel,
  .remove-confirmation-delete {
    padding: 10px 16px;

    border-radius: 999px;

    cursor: pointer;

    font-family: inherit;
    font-weight: 700;
  }

  .remove-confirmation-cancel {
    border: 1px solid #b8c2bd;

    background: #ffffff;

    color: #26342e;
  }

  .remove-confirmation-cancel:hover {
    background: #f4f6f5;
  }

  .remove-confirmation-delete {
    border: 1px solid #b42318;

    background: #b42318;

    color: #ffffff;
  }

  .remove-confirmation-delete:hover {
    background: #8f1c14;
  }

  @media (max-width: 760px) {
    .photo-editor-backdrop {
      padding: 10px;
    }

    .photo-editor-modal {
      width: calc(100vw - 20px);
      height: calc(100vh - 20px);

      max-height: calc(100vh - 20px);

      border-radius: 12px;
    }

    .photo-editor-header {
      min-height: 56px;

      padding: 10px 16px;
    }

    .photo-editor-body {
      grid-template-columns: 1fr;
      grid-template-rows:
        minmax(280px, 1fr)
        auto;

      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .crop-area {
      min-height: 280px;
    }

    .editor-controls {
      overflow: visible;

      padding: 18px 16px;

      border-top: 1px solid #e6e9e7;
      border-left: 0;
    }

    .desktop-replace-button,
    .desktop-primary-button {
      display: none;
    }

    .mobile-photo-actions,
    .mobile-replace-actions {
      display: grid;

      grid-template-columns: repeat(2, minmax(0, 1fr));

      gap: 10px;

      width: 100%;
    }

    .mobile-replace-actions {
      margin-top: 22px;
    }

    .mobile-photo-button {
      display: flex;

      align-items: center;
      justify-content: center;

      gap: 7px;

      padding: 11px 10px;

      background: #edf2ef;

      color: #154734;
    }

    .photo-editor-footer {
      position: sticky;

      bottom: 0;

      min-height: 58px;

      padding: 10px 14px;

      background: #ffffff;
    }
  }

  @media (max-width: 760px) {
    .remove-confirmation-backdrop {
      padding: 14px;
    }

    .remove-confirmation-card {
      width: min(420px, calc(100vw - 28px));
    }

    .remove-confirmation-actions {
      padding: 12px 16px;
    }
  }

  @media (max-width: 420px) {
    .mobile-photo-actions,
    .mobile-replace-actions {
      grid-template-columns: 1fr;
    }
  }
</style>
