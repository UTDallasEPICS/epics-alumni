<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

  import type { CommunityPost } from '../../../shared/community'

  const props = defineProps<{
    post: CommunityPost
  }>()

  const emit = defineEmits<{
    deleted: []
  }>()

  const menuOpen = ref(false)

  const deleteModalOpen = ref(false)

  const deleting = ref(false)

  const deleteError = ref('')

  const imageViewerOpen = ref(false)

  const imageViewerIndex = ref(0)

  const authorRoute = computed(() => {
    /*
     * Your own post always opens your own profile page.
     */
    if (props.post.isOwner) {
      return '/profile'
    }

    /*
     * Other users only link when their People profile
     * is published.
     */
    if (props.post.author.profileId) {
      return `/people/${props.post.author.profileId}`
    }

    return null
  })

  function initials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
  }

  function formatPostTime(value: string | number | Date) {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return ''
    }

    const difference = Date.now() - date.getTime()

    const minute = 60 * 1000
    const hour = 60 * minute
    const day = 24 * hour

    if (difference < minute) {
      return 'Just now'
    }

    if (difference < hour) {
      return `${Math.floor(difference / minute)}m`
    }

    if (difference < day) {
      return `${Math.floor(difference / hour)}h`
    }

    if (difference < 7 * day) {
      return `${Math.floor(difference / day)}d`
    }

    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    })
  }

  function toggleMenu(event: MouseEvent) {
    event.stopPropagation()

    menuOpen.value = !menuOpen.value
  }

  function openDeleteModal() {
    menuOpen.value = false

    deleteError.value = ''

    deleteModalOpen.value = true
  }

  function closeDeleteModal() {
    if (deleting.value) {
      return
    }

    deleteModalOpen.value = false

    deleteError.value = ''
  }

  async function deletePost() {
    if (deleting.value) {
      return
    }

    deleting.value = true

    deleteError.value = ''

    try {
      await $fetch(`/api/posts/${props.post.id}`, {
        method: 'DELETE',
      })

      deleteModalOpen.value = false

      emit('deleted')
    } catch (error: unknown) {
      const requestError = error as {
        data?: { statusMessage?: string }
        statusMessage?: string
      } | null | undefined

      deleteError.value =
        requestError?.data?.statusMessage || requestError?.statusMessage || 'Unable to delete this post.'
    } finally {
      deleting.value = false
    }
  }

  function openImage(index: number) {
    imageViewerIndex.value = index

    imageViewerOpen.value = true
  }

  function closeImageViewer() {
    imageViewerOpen.value = false
  }

  function closeMenu() {
    menuOpen.value = false
  }

  onMounted(() => {
    document.addEventListener('click', closeMenu)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', closeMenu)
  })
</script>

<template>
  <article class="post-card">
    <header class="post-header">
      <!-- CLICKABLE AUTHOR -->
      <NuxtLink v-if="authorRoute" :to="authorRoute" class="author">
        <div class="avatar">
          <img
            v-if="props.post.author.image"
            :src="props.post.author.image"
            :alt="`${props.post.author.name} profile picture`"
          />

          <span v-else>
            {{ initials(props.post.author.name) }}
          </span>
        </div>

        <div class="author-details">
          <strong>{{ props.post.author.name }}</strong>

          <span>
            {{ formatPostTime(props.post.createdAt) }}

            ·

            <UIcon name="i-lucide-users" />
          </span>
        </div>
      </NuxtLink>

      <!-- NON-PUBLIC OTHER USER -->
      <div v-else class="author author-disabled">
        <div class="avatar">
          <img
            v-if="props.post.author.image"
            :src="props.post.author.image"
            :alt="`${props.post.author.name} profile picture`"
          />

          <span v-else>
            {{ initials(props.post.author.name) }}
          </span>
        </div>

        <div class="author-details">
          <strong>{{ props.post.author.name }}</strong>

          <span>
            {{ formatPostTime(props.post.createdAt) }}

            ·

            <UIcon name="i-lucide-users" />
          </span>
        </div>
      </div>

      <!-- OWNER MENU -->
      <div v-if="props.post.isOwner" class="post-menu-wrapper">
        <button
          class="post-menu-button"
          type="button"
          aria-label="Post options"
          @click="toggleMenu"
        >
          <UIcon name="i-lucide-ellipsis" />
        </button>

        <div v-if="menuOpen" class="post-menu" @click.stop>
          <button type="button" @click="openDeleteModal">
            <UIcon name="i-lucide-trash-2" />

            Delete post
          </button>
        </div>
      </div>
    </header>

    <p v-if="props.post.message" class="post-message">
      {{ props.post.message }}
    </p>

    <div v-if="props.post.images.length" class="post-media-section">
      <CommunityImageGrid
        :images="props.post.images"
        :author-name="props.post.author.name"
        @open="openImage"
      />
    </div>

    <CommunityImageViewer
      v-if="imageViewerOpen"
      :images="props.post.images"
      :start-index="imageViewerIndex"
      :author-name="props.post.author.name"
      @close="closeImageViewer"
    />

    <CommunityDeletePostModal
      v-if="deleteModalOpen"
      :deleting="deleting"
      :error="deleteError"
      @cancel="closeDeleteModal"
      @confirm="deletePost"
    />
  </article>
</template>

<style scoped>
  .post-card {
    width: 100%;

    overflow: hidden;

    box-sizing: border-box;

    padding: 20px 0 18px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;
  }

  .post-header {
    position: relative;

    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;

    padding: 0 22px;
  }

  .author {
    width: fit-content;

    display: flex;
    align-items: center;
    gap: 11px;

    color: inherit;

    text-decoration: none;

    cursor: pointer;
  }

  .author:hover .author-details strong {
    color: #154734;

    text-decoration: underline;
  }

  .author-disabled {
    cursor: default;
  }

  .author-disabled:hover .author-details strong {
    color: #222;

    text-decoration: none;
  }

  .avatar {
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

  .avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  .author-details {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .author-details strong {
    color: #222;

    font-size: 15px;
    font-weight: 750;
  }

  .author-details span {
    display: flex;
    align-items: center;
    gap: 3px;

    color: #777;

    font-size: 12px;
  }

  .post-menu-wrapper {
    position: relative;
  }

  .post-menu-button {
    width: 38px;
    height: 38px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #555;

    font-size: 23px;

    cursor: pointer;
  }

  .post-menu-button:hover {
    background: #f2f2f2;
  }

  .post-menu {
    position: absolute;
    top: 42px;
    right: 0;

    z-index: 20;

    width: 175px;

    overflow: hidden;

    padding: 6px;

    border: 1px solid #ddd;
    border-radius: 9px;

    background: white;

    box-shadow: 0 7px 22px rgba(0, 0, 0, 0.16);
  }

  .post-menu button {
    width: 100%;

    display: flex;
    align-items: center;
    gap: 9px;

    padding: 10px 11px;

    border: 0;
    border-radius: 7px;

    background: transparent;

    color: #b42318;

    font: inherit;
    font-size: 14px;
    font-weight: 600;

    text-align: left;

    cursor: pointer;
  }

  .post-menu button:hover {
    background: #fff0ef;
  }

  .post-message {
    margin: 15px 22px 0;

    color: #222;

    font-size: 15px;
    line-height: 1.55;

    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /*
   * Media gets its own white padded area.
   * This makes the post feel like one contained card,
   * similar to LinkedIn.
   */
  .post-media-section {
    margin-top: 16px;

    padding: 0 18px;
  }

  @media (max-width: 700px) {
    .post-card {
      padding-bottom: 14px;
    }

    .post-header {
      padding: 0 16px;
    }

    .post-message {
      margin-left: 16px;
      margin-right: 16px;
    }

    .post-media-section {
      padding: 0 12px;
    }
  }
</style>
