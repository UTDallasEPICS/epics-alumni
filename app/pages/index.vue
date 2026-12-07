<script setup lang="ts">
  interface FeedPost {
    id: string
    caption: string
    authorName: string
    createdAt: string
    imageUrl: string
    canDelete: boolean
  }

  const toast = useToast()
  const showComposer = ref(false)
  const caption = ref('')
  const selectedImage = ref<File | null>(null)
  const previewUrl = ref('')
  const fileInput = ref<HTMLInputElement | null>(null)
  const publishing = ref(false)
  const confirmDeleteId = ref<string | null>(null)
  const deletingId = ref<string | null>(null)

  const {
    data: feedPosts,
    status,
    error: feedError,
    refresh,
  } = await useFetch<FeedPost[]>('/api/posts', {
    server: false,
    default: () => [],
  })

  function clearPicture(resetInput = true) {
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
    selectedImage.value = null
    if (resetInput && fileInput.value) fileInput.value.value = ''
  }

  function choosePicture(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0]
    if (!file) return
    clearPicture(false)

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      clearPicture()
      toast.add({ title: 'Choose a JPG, PNG, or WebP picture smaller than 2 MB.', color: 'error' })
      return
    }

    selectedImage.value = file
    previewUrl.value = URL.createObjectURL(file)
  }

  function cancelPost() {
    if (publishing.value) return
    clearPicture()
    caption.value = ''
    showComposer.value = false
  }

  async function publishPost() {
    if (publishing.value) return
    if (!selectedImage.value || !caption.value.trim() || caption.value.trim().length > 500) {
      toast.add({ title: 'Add a picture and a caption of up to 500 characters.', color: 'error' })
      return
    }

    publishing.value = true
    const formData = new FormData()
    formData.append('image', selectedImage.value)
    formData.append('caption', caption.value.trim())

    try {
      await $fetch('/api/posts', { method: 'POST', body: formData })
    } catch (error: unknown) {
      const failure = error as { data?: { statusMessage?: string } }
      toast.add({
        title: 'Could not publish post',
        description: failure.data?.statusMessage || 'Please try again.',
        color: 'error',
      })
      return
    } finally {
      publishing.value = false
    }

    cancelPost()
    toast.add({ title: 'Your post was published.', color: 'success' })
    await refresh()
  }

  async function deletePost(postId: string) {
    if (deletingId.value || !feedPosts.value.some((post) => post.id === postId && post.canDelete))
      return
    deletingId.value = postId

    try {
      await $fetch(`/api/posts/${postId}`, { method: 'DELETE' })
    } catch (error: unknown) {
      const failure = error as { data?: { statusMessage?: string } }
      toast.add({
        title: 'Could not delete post',
        description: failure.data?.statusMessage || 'Please try again.',
        color: 'error',
      })
      return
    } finally {
      deletingId.value = null
    }

    feedPosts.value = feedPosts.value.filter((post) => post.id !== postId)
    confirmDeleteId.value = null
    toast.add({ title: 'Your post was deleted.', color: 'success' })
    await refresh()
  }

  let refreshTimer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && status.value !== 'pending') void refresh()
    }, 15000)
  })
  onBeforeUnmount(() => {
    clearPicture()
    if (refreshTimer) clearInterval(refreshTimer)
  })
</script>

<template>
  <div class="landing-page">
    <div class="page-container">
      <!-- Floating left menu -->
      <aside class="community-card">
        <h2>Community</h2>

        <NuxtLink to="/newsletters"> Past Newsletters </NuxtLink>

        <NuxtLink to="/project-partners"> Project Partners </NuxtLink>

        <NuxtLink to="/alumni-spotlights"> Alumni Spotlights </NuxtLink>
      </aside>

      <!-- Main feed -->
      <main class="feed">
        <section class="feed-card">
          <div class="feed-heading">
            <h1>EPICS Community</h1>
            <button
              v-if="!showComposer"
              type="button"
              class="post-button"
              @click="showComposer = true"
            >
              Add Post
            </button>
          </div>

          <form v-if="showComposer" class="post-form" @submit.prevent="publishPost">
            <label for="post-picture">Picture</label>
            <input
              id="post-picture"
              ref="fileInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              :disabled="publishing"
              @change="choosePicture"
            />
            <p class="post-help">JPG, PNG, or WebP. Maximum 2 MB.</p>
            <img
              v-if="previewUrl"
              :src="previewUrl"
              alt="Preview of your selected picture"
              class="post-picture"
            />

            <label for="post-caption">Caption</label>
            <textarea
              id="post-caption"
              v-model="caption"
              maxlength="500"
              rows="4"
              required
              :disabled="publishing"
              placeholder="Share your project or an update..."
            />
            <p class="post-help">{{ caption.length }}/500 characters</p>

            <div class="post-actions">
              <button
                type="button"
                class="cancel-button"
                :disabled="publishing"
                @click="cancelPost"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="post-button"
                :disabled="publishing || !selectedImage || !caption.trim()"
              >
                {{ publishing ? 'Publishing...' : 'Publish Post' }}
              </button>
            </div>
          </form>
        </section>

        <section v-if="feedError" class="feed-card" role="alert">
          <p>Could not load posts.</p>
          <button
            type="button"
            class="post-button"
            :disabled="status === 'pending'"
            @click="refresh()"
          >
            Try Again
          </button>
        </section>
        <p v-else-if="status === 'pending' && !feedPosts.length" role="status">Loading posts...</p>
        <section v-else-if="!feedPosts.length" class="feed-card">
          No posts yet. Share the first update!
        </section>

        <article v-for="post in feedPosts" :key="post.id" class="feed-card">
          <header class="post-author">
            <strong>{{ post.authorName || 'EPICS member' }}</strong>
            <time :datetime="post.createdAt">{{ post.createdAt.slice(0, 10) }}</time>
            <button
              v-if="post.canDelete"
              type="button"
              class="delete-button"
              aria-label="Delete post"
              :disabled="deletingId !== null"
              @click="confirmDeleteId = post.id"
            >
              Delete
            </button>
          </header>
          <div
            v-if="confirmDeleteId === post.id"
            class="delete-confirmation"
            role="group"
            aria-label="Confirm post deletion"
          >
            <p>Delete this post and its picture? This cannot be undone.</p>
            <div class="post-actions">
              <button
                type="button"
                class="cancel-button"
                :disabled="deletingId !== null"
                @click="confirmDeleteId = null"
              >
                Keep Post
              </button>
              <button
                type="button"
                class="delete-button"
                :disabled="deletingId !== null"
                @click="deletePost(post.id)"
              >
                {{ deletingId === post.id ? 'Deleting...' : 'Delete Post' }}
              </button>
            </div>
          </div>
          <img :src="post.imageUrl" :alt="post.caption" class="post-picture" loading="lazy" />
          <p class="post-caption">{{ post.caption }}</p>
        </article>

        <section class="feed-card newsletter-card"><h3>Most current newsletter</h3></section>
      </main>
    </div>
  </div>
</template>

<style scoped>
  .landing-page {
    min-height: 100vh;
    background-color: #f3f2ef;
    padding: 32px 24px;
    box-sizing: border-box;
  }

  .page-container {
    width: 100%;
    max-width: 1200px;

    margin: 0 auto;

    display: grid;
    grid-template-columns: 220px minmax(0, 700px);
    gap: 24px;

    justify-content: center;
    align-items: start;
  }

  /* ---------------- LEFT COMMUNITY CARD ---------------- */

  .community-card {
    background-color: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;

    padding: 24px 18px;

    display: flex;
    flex-direction: column;
    gap: 22px;

    position: sticky;
    top: 100px;
  }

  .community-card h2 {
    margin: 0;

    color: #154734;

    font-size: 20px;
    font-weight: 700;
  }

  .community-card a {
    color: #333;

    text-decoration: none;

    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;

    transition: color 0.2s ease;
  }

  .community-card a:hover {
    color: #e87500;
  }

  /* ---------------- MAIN FEED ---------------- */

  .feed {
    width: 100%;

    display: flex;
    flex-direction: column;

    gap: 24px;
  }

  .feed-card {
    width: 100%;

    background-color: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;

    padding: 32px;

    box-sizing: border-box;
  }

  /* ---------------- PROJECT POST ---------------- */

  .project-image {
    width: 100%;
    height: 260px;

    background-color: #d9d9d9;

    border-radius: 8px;

    display: flex;
    align-items: center;
    justify-content: center;

    text-align: center;

    font-size: 18px;

    margin-bottom: 24px;
  }

  .project-description {
    margin: 0;

    font-size: 18px;
    line-height: 1.5;

    color: #222;
  }

  /* ---------------- NEWSLETTER ---------------- */

  .newsletter-card {
    min-height: 180px;
  }

  .newsletter-card h3 {
    margin: 0;

    font-size: 20px;
    font-weight: 600;

    color: #222;
  }

  /* ---------------- RESPONSIVE ---------------- */

  @media (max-width: 900px) {
    .landing-page {
      padding: 20px;
    }

    .page-container {
      grid-template-columns: 180px minmax(0, 1fr);
      gap: 18px;
    }

    .community-card {
      padding: 20px 14px;
    }

    .feed-card {
      padding: 24px;
    }
  }

  @media (max-width: 700px) {
    .page-container {
      display: block;
    }

    .community-card {
      position: static;

      margin-bottom: 20px;

      flex-direction: row;
      flex-wrap: wrap;

      align-items: center;
    }

    .community-card h2 {
      width: 100%;
    }

    .feed-card {
      padding: 20px;
    }

    .project-image {
      height: 220px;
    }
  }

  .feed {
    color: #222;
  }
  .feed-heading,
  .post-actions,
  .post-author {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }
  .feed-heading h1 {
    margin: 0;
    color: #154734;
    font-size: 24px;
    font-weight: 700;
  }
  .post-form {
    display: grid;
    gap: 12px;
    margin-top: 24px;
  }
  .post-form label {
    font-weight: 600;
  }
  .post-form input[type='file'] {
    width: 100%;
    min-width: 0;
  }
  .post-form textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 12px;
    border: 1px solid #aaa;
    border-radius: 8px;
    background: white;
    color: #222;
    font: inherit;
    resize: vertical;
  }
  .post-button,
  .cancel-button {
    padding: 10px 18px;
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .post-button {
    background: #154734;
    color: white;
  }
  .post-button:hover:not(:disabled) {
    background: #0c3324;
  }
  .cancel-button {
    background: #e8e8e8;
    color: #222;
  }
  .post-button:disabled,
  .cancel-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .post-picture {
    display: block;
    width: 100%;
    max-height: 600px;
    object-fit: contain;
    border-radius: 8px;
    background: #f3f2ef;
  }
  .post-author {
    margin-bottom: 16px;
  }
  .post-author time,
  .post-help {
    color: #666;
    font-size: 14px;
  }
  .post-help {
    margin: 0;
  }
  .post-caption {
    margin: 18px 0 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .delete-button {
    padding: 8px 14px;
    border: 1px solid #b42318;
    border-radius: 8px;
    background: white;
    color: #b42318;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .delete-button:hover:not(:disabled) {
    background: #fff0ee;
  }
  .delete-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .delete-confirmation {
    padding: 16px;
    margin-bottom: 16px;
    border: 1px solid #f0b4ac;
    border-radius: 8px;
    background: #fff8f7;
  }
  .delete-confirmation p {
    margin: 0 0 12px;
  }
</style>
