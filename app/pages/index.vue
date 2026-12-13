<script setup lang="ts">
  import { computed, ref } from 'vue'

  import type { CommunityCurrentUser, CommunityPost } from '../../shared/community'

  interface CurrentProfileResponse {
    user?: {
      id?: string
      name?: string
      image?: string | null
    }

    id?: string
    name?: string
    image?: string | null
  }

  const composerOpen = ref(false)

  const {
    data: posts,
    pending,
    error: feedError,
    refresh,
  } = await useFetch<CommunityPost[]>('/api/posts', {
    default: () => [],
  })

  const { data: currentProfile } = await useFetch<CurrentProfileResponse>('/api/profile', {
    default: () => ({}),
  })

  const currentUser = computed<CommunityCurrentUser>(() => {
    const data = currentProfile.value

    return {
      id: data?.user?.id || data?.id || '',

      name: data?.user?.name || data?.name || 'EPICS Member',

      image: data?.user?.image || data?.image || null,
    }
  })

  function openComposer() {
    composerOpen.value = true
  }

  function closeComposer() {
    composerOpen.value = false
  }

  async function refreshFeed() {
    await refresh()
  }
</script>

<template>
  <div class="landing-page">
    <div class="page-container">
      <CommunitySidebar @create-post="openComposer" />

      <main class="feed">
        <!-- COMMUNITY FEED HEADER CARD -->
        <section class="feed-heading-card">
          <div class="feed-heading">
            <div class="feed-heading-copy">
              <div class="feed-heading-icon">
                <UIcon name="i-lucide-newspaper" />
              </div>

              <div>
                <h1>Community Feed</h1>

                <p>See what members of the EPICS community are sharing.</p>
              </div>
            </div>

            <button class="mobile-create-button" type="button" @click="openComposer">
              <UIcon name="i-lucide-plus" />

              Post
            </button>
          </div>
        </section>

        <!-- LOADING -->
        <section v-if="pending" class="feed-state">
          <UIcon class="state-icon spinning" name="i-lucide-loader-circle" />

          <p>Loading community posts...</p>
        </section>

        <!-- ERROR -->
        <section v-else-if="feedError" class="feed-state">
          <UIcon class="state-icon" name="i-lucide-circle-alert" />

          <h2>Unable to load the feed</h2>

          <p>Please try again.</p>

          <button type="button" @click="refreshFeed">Try Again</button>
        </section>

        <!-- EMPTY -->
        <section v-else-if="posts.length === 0" class="feed-state">
          <UIcon class="state-icon" name="i-lucide-message-square-plus" />

          <h2>Start the conversation</h2>

          <p>There are no community posts yet. Be the first person to share an update.</p>

          <button type="button" @click="openComposer">Create the first post</button>
        </section>

        <!-- POSTS -->
        <template v-else>
          <CommunityPostCard
            v-for="post in posts"
            :key="post.id"
            :post="post"
            @deleted="refreshFeed"
          />
        </template>
      </main>
    </div>

    <CommunityPostComposer
      :open="composerOpen"
      :current-user="currentUser"
      @close="closeComposer"
      @posted="refreshFeed"
    />
  </div>
</template>

<style scoped>
  .landing-page {
    min-height: 100vh;

    box-sizing: border-box;

    padding: 32px 24px 56px;

    background: #f3f2ef;
  }

  .page-container {
    width: 100%;
    max-width: 1200px;

    display: grid;
    grid-template-columns: 240px minmax(0, 700px);
    gap: 24px;

    justify-content: center;
    align-items: start;

    margin: 0 auto;
  }

  /* ---------------------------------------------------------------------- */
  /* FEED                                                                   */
  /* ---------------------------------------------------------------------- */

  .feed {
    width: 100%;

    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* ---------------------------------------------------------------------- */
  /* FEED HEADER CARD                                                       */
  /* ---------------------------------------------------------------------- */

  .feed-heading-card {
    width: 100%;

    box-sizing: border-box;

    padding: 20px 22px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;

    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  }

  .feed-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .feed-heading-copy {
    min-width: 0;

    display: flex;
    align-items: center;
    gap: 13px;
  }

  .feed-heading-icon {
    width: 42px;
    height: 42px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex: 0 0 42px;

    border-radius: 10px;

    background: #edf6f1;

    color: #154734;

    font-size: 21px;
  }

  .feed-heading h1 {
    margin: 0 0 4px;

    color: #222;

    font-size: 23px;
    font-weight: 750;
  }

  .feed-heading p {
    margin: 0;

    color: #666;

    font-size: 14px;
    line-height: 1.4;
  }

  .mobile-create-button {
    display: none;
  }

  /* ---------------------------------------------------------------------- */
  /* FEED STATES                                                            */
  /* ---------------------------------------------------------------------- */

  .feed-state {
    width: 100%;
    min-height: 230px;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    box-sizing: border-box;

    padding: 34px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;

    text-align: center;
  }

  .state-icon {
    margin-bottom: 12px;

    color: #154734;

    font-size: 30px;
  }

  .spinning {
    animation: spin 1s linear infinite;
  }

  .feed-state h2 {
    margin: 0 0 6px;

    color: #222;

    font-size: 19px;
  }

  .feed-state p {
    max-width: 400px;

    margin: 0;

    color: #666;

    font-size: 14px;
    line-height: 1.5;
  }

  .feed-state button {
    margin-top: 17px;

    padding: 9px 17px;

    border: 1px solid #154734;
    border-radius: 999px;

    background: white;

    color: #154734;

    font: inherit;
    font-size: 14px;
    font-weight: 700;

    cursor: pointer;
  }

  .feed-state button:hover {
    background: #edf6f1;
  }

  /* ---------------------------------------------------------------------- */
  /* ANIMATION                                                              */
  /* ---------------------------------------------------------------------- */

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* RESPONSIVE                                                             */
  /* ---------------------------------------------------------------------- */

  @media (max-width: 900px) {
    .page-container {
      grid-template-columns: 200px minmax(0, 1fr);

      gap: 18px;
    }

    .feed-heading-card {
      padding: 18px;
    }
  }

  @media (max-width: 700px) {
    .landing-page {
      padding: 16px 12px 40px;
    }

    .page-container {
      display: block;
    }

    .feed-heading-card {
      padding: 16px;
    }

    .feed-heading-copy {
      gap: 10px;
    }

    .feed-heading-icon {
      width: 38px;
      height: 38px;

      flex-basis: 38px;

      font-size: 19px;
    }

    .feed-heading h1 {
      font-size: 20px;
    }

    .feed-heading p {
      font-size: 13px;
    }

    .mobile-create-button {
      flex-shrink: 0;

      display: flex;
      align-items: center;
      gap: 5px;

      padding: 8px 13px;

      border: 0;
      border-radius: 999px;

      background: #154734;

      color: white;

      font: inherit;
      font-size: 13px;
      font-weight: 700;

      cursor: pointer;
    }
  }

  @media (max-width: 480px) {
    .feed-heading-icon {
      display: none;
    }

    .feed-heading-card {
      padding: 14px;
    }
  }
</style>
