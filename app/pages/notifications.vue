<script setup lang="ts">
  interface NotificationItem {
    id: string

    message: string

    createdAt: string | number | Date

    images: string[]

    author: {
      id: string
      name: string
      image: string | null
    }
  }

  interface SubscriptionResponse {
    subscribed: boolean
  }

  const {
    data: notifications,
    pending,
    error,
    refresh,
  } = await useFetch<NotificationItem[]>('/api/notifications', {
    default: () => [],
  })

  const { data: subscription, refresh: refreshSubscription } = await useFetch<SubscriptionResponse>(
    '/api/notifications/subscription',
    {
      default: () => ({
        subscribed: true,
      }),
    }
  )

  const updatingSubscription = ref(false)

  function initials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
  }

  function formatTime(value: string | number | Date) {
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
    })
  }

  function shortMessage(message: string) {
    const trimmed = message.trim()

    if (trimmed.length <= 180) {
      return trimmed
    }

    return `${trimmed.slice(0, 180)}…`
  }

  async function refreshNotifications() {
    await refresh()
  }

  async function toggleSubscription() {
    if (updatingSubscription.value) {
      return
    }

    updatingSubscription.value = true

    try {
      await $fetch('/api/notifications/subscription', {
        method: 'PUT',

        body: {
          subscribed: !subscription.value?.subscribed,
        },
      })

      await refreshSubscription()
    } finally {
      updatingSubscription.value = false
    }
  }

  onMounted(async () => {
    try {
      await $fetch('/api/notifications/seen', {
        method: 'POST',
      })

      window.dispatchEvent(new CustomEvent('notifications-updated'))
    } catch (error) {
      console.error('Unable to mark notifications as seen', error)
    }
  })
</script>

<template>
  <div class="notifications-page">
    <div class="notifications-layout">
      <!-- LEFT SIDEBAR -->
      <aside class="notification-sidebar">
        <div class="sidebar-icon">
          <UIcon name="i-lucide-bell" />
        </div>

        <h2>Notifications</h2>

        <p>Stay updated on important posts and announcements from the EPICS community.</p>

        <div class="sidebar-divider" />

        <div class="subscription-section">
          <div class="subscription-heading">
            <div>
              <strong>EPICS Announcements</strong>

              <p v-if="subscription?.subscribed">You are subscribed to community announcements.</p>

              <p v-else>You are not currently receiving community announcements.</p>
            </div>

            <UIcon name="i-lucide-mail" />
          </div>

          <button
            class="subscription-button"
            :class="{
              subscribed: subscription?.subscribed,
            }"
            type="button"
            :disabled="updatingSubscription"
            @click="toggleSubscription"
          >
            {{
              updatingSubscription
                ? 'Updating...'
                : subscription?.subscribed
                  ? 'Subscribed'
                  : 'Subscribe'
            }}
          </button>

          <p class="future-note">
            Future versions can also send subscribed announcements directly by email.
          </p>
        </div>
      </aside>

      <!-- MAIN CONTENT -->
      <main class="notification-main">
        <!-- HEADER -->
        <section class="notification-heading-card">
          <div>
            <h1>Notifications</h1>

            <p>Important updates from the EPICS community.</p>
          </div>

          <button
            class="refresh-button"
            type="button"
            aria-label="Refresh notifications"
            @click="refreshNotifications"
          >
            <UIcon name="i-lucide-refresh-cw" />
          </button>
        </section>

        <!-- LOADING -->
        <section v-if="pending" class="notification-state">
          <UIcon class="state-icon spinning" name="i-lucide-loader-circle" />

          <p>Loading notifications...</p>
        </section>

        <!-- ERROR -->
        <section v-else-if="error" class="notification-state">
          <UIcon class="state-icon" name="i-lucide-circle-alert" />

          <h2>Unable to load notifications</h2>

          <p>Please try again.</p>

          <button type="button" @click="refreshNotifications">Try Again</button>
        </section>

        <!-- EMPTY -->
        <section v-else-if="notifications.length === 0" class="notification-state">
          <UIcon class="state-icon" name="i-lucide-bell-off" />

          <h2>No notifications yet</h2>

          <p>Important EPICS announcements will appear here.</p>
        </section>

        <!-- NOTIFICATIONS -->
        <section v-else class="notification-list">
          <article
            v-for="notification in notifications"
            :key="notification.id"
            class="notification-item"
          >
            <!-- AVATAR -->
            <div class="notification-avatar">
              <img
                v-if="notification.author.image"
                :src="notification.author.image"
                :alt="`${notification.author.name} profile picture`"
              />

              <span v-else>
                {{ initials(notification.author.name) }}
              </span>
            </div>

            <!-- MAIN TEXT AREA -->
            <div class="notification-content">
              <p class="notification-message">
                <strong>
                  {{ notification.author.name }}
                </strong>

                posted an EPICS announcement
              </p>

              <p v-if="notification.message" class="notification-preview">
                {{ shortMessage(notification.message) }}
              </p>

              <NuxtLink to="/" class="view-link">
                View in Community Feed

                <UIcon name="i-lucide-arrow-right" />
              </NuxtLink>
            </div>

            <!-- FIXED RIGHT COLUMN -->
            <div class="notification-side">
              <span class="notification-time">
                {{ formatTime(notification.createdAt) }}
              </span>

              <div v-if="notification.images.length" class="notification-thumbnail">
                <img :src="notification.images[0]" alt="Announcement image" />
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
  .notifications-page {
    min-height: 100vh;

    box-sizing: border-box;

    padding: 32px 24px 56px;

    background: #f3f2ef;
  }

  .notifications-layout {
    width: 100%;
    max-width: 1080px;

    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 24px;

    align-items: start;

    margin: 0 auto;
  }

  /* ---------------------------------------------------------------------- */
  /* SIDEBAR                                                                */
  /* ---------------------------------------------------------------------- */

  .notification-sidebar {
    position: sticky;
    top: 100px;

    box-sizing: border-box;

    padding: 22px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;
  }

  .sidebar-icon {
    width: 42px;
    height: 42px;

    display: flex;
    align-items: center;
    justify-content: center;

    margin-bottom: 14px;

    border-radius: 10px;

    background: #edf6f1;

    color: #154734;

    font-size: 21px;
  }

  .notification-sidebar h2 {
    margin: 0 0 8px;

    color: #154734;

    font-size: 20px;
    font-weight: 750;
  }

  .notification-sidebar > p {
    margin: 0;

    color: #666;

    font-size: 14px;
    line-height: 1.5;
  }

  .sidebar-divider {
    height: 1px;

    margin: 20px 0;

    background: #e3e3e3;
  }

  /* ---------------------------------------------------------------------- */
  /* SUBSCRIPTION                                                           */
  /* ---------------------------------------------------------------------- */

  .subscription-section {
    display: flex;
    flex-direction: column;
    gap: 13px;
  }

  .subscription-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;

    color: #154734;
  }

  .subscription-heading > div {
    min-width: 0;
  }

  .subscription-heading strong {
    color: #333;

    font-size: 13px;
  }

  .subscription-heading p {
    margin: 5px 0 0;

    color: #777;

    font-size: 11px;
    line-height: 1.4;
  }

  .subscription-button {
    width: 100%;

    padding: 10px 14px;

    border: 1px solid #154734;
    border-radius: 999px;

    background: white;

    color: #154734;

    font: inherit;
    font-size: 12px;
    font-weight: 700;

    cursor: pointer;
  }

  .subscription-button.subscribed {
    background: #154734;

    color: white;
  }

  .subscription-button:disabled {
    opacity: 0.6;

    cursor: not-allowed;
  }

  .future-note {
    margin: 0;

    color: #888;

    font-size: 10px;
    line-height: 1.4;
  }

  /* ---------------------------------------------------------------------- */
  /* MAIN                                                                   */
  /* ---------------------------------------------------------------------- */

  .notification-main {
    min-width: 0;

    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .notification-heading-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;

    padding: 20px 22px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;
  }

  .notification-heading-card h1 {
    margin: 0 0 4px;

    color: #222;

    font-size: 23px;
    font-weight: 750;
  }

  .notification-heading-card p {
    margin: 0;

    color: #666;

    font-size: 14px;
  }

  .refresh-button {
    width: 38px;
    height: 38px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex: 0 0 38px;

    border: 0;
    border-radius: 50%;

    background: transparent;

    color: #154734;

    font-size: 19px;

    cursor: pointer;
  }

  .refresh-button:hover {
    background: #edf6f1;
  }

  /* ---------------------------------------------------------------------- */
  /* NOTIFICATION LIST                                                      */
  /* ---------------------------------------------------------------------- */

  .notification-list {
    overflow: hidden;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;
  }

  /*
   * IMPORTANT:
   *
   * The right column is ALWAYS 120px wide.
   *
   * This gives every notification the same invisible boundary,
   * whether or not it has an image.
   */
  .notification-item {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) 120px;
    gap: 14px;

    align-items: start;

    padding: 18px 20px;

    border-bottom: 1px solid #e5e5e5;

    transition: background 0.15s ease;
  }

  .notification-item:last-child {
    border-bottom: 0;
  }

  .notification-item:hover {
    background: #f8faf9;
  }

  /* ---------------------------------------------------------------------- */
  /* AVATAR                                                                 */
  /* ---------------------------------------------------------------------- */

  .notification-avatar {
    width: 48px;
    height: 48px;

    display: flex;
    align-items: center;
    justify-content: center;

    overflow: hidden;

    border-radius: 50%;

    background: #154734;

    color: white;

    font-size: 13px;
    font-weight: 750;
  }

  .notification-avatar img {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  /* ---------------------------------------------------------------------- */
  /* CENTER CONTENT                                                         */
  /* ---------------------------------------------------------------------- */

  .notification-content {
    min-width: 0;

    padding-top: 1px;
  }

  .notification-message {
    margin: 0;

    color: #333;

    font-size: 14px;
    line-height: 1.4;

    overflow-wrap: anywhere;
  }

  .notification-message strong {
    color: #222;
  }

  .notification-preview {
    margin: 7px 0 9px;

    color: #555;

    font-size: 13px;
    line-height: 1.45;

    overflow-wrap: anywhere;
  }

  .view-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;

    color: #154734;

    text-decoration: none;

    font-size: 12px;
    font-weight: 700;
  }

  .view-link:hover {
    text-decoration: underline;
  }

  /* ---------------------------------------------------------------------- */
  /* FIXED RIGHT COLUMN                                                      */
  /* ---------------------------------------------------------------------- */

  .notification-side {
    width: 120px;
    min-width: 120px;

    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;

    box-sizing: border-box;
  }

  .notification-time {
    display: block;

    width: 100%;

    color: #777;

    font-size: 12px;
    line-height: 1.2;

    text-align: right;

    white-space: nowrap;
  }

  .notification-thumbnail {
    width: 82px;
    height: 64px;

    overflow: hidden;

    border: 1px solid #ddd;
    border-radius: 7px;

    background: #f4f4f4;
  }

  .notification-thumbnail img {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: cover;
  }

  /* ---------------------------------------------------------------------- */
  /* STATES                                                                 */
  /* ---------------------------------------------------------------------- */

  .notification-state {
    min-height: 230px;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    box-sizing: border-box;

    padding: 35px;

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

  .notification-state h2 {
    margin: 0 0 6px;

    font-size: 18px;
  }

  .notification-state p {
    margin: 0;

    color: #666;

    font-size: 14px;
  }

  .notification-state button {
    margin-top: 16px;

    padding: 9px 16px;

    border: 1px solid #154734;
    border-radius: 999px;

    background: white;

    color: #154734;

    font: inherit;
    font-size: 13px;
    font-weight: 700;

    cursor: pointer;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* RESPONSIVE                                                             */
  /* ---------------------------------------------------------------------- */

  @media (max-width: 800px) {
    .notifications-layout {
      grid-template-columns: 190px minmax(0, 1fr);
      gap: 18px;
    }

    .notification-sidebar {
      padding: 18px;
    }

    /*
     * Keep the invisible right boundary,
     * but make it smaller on tablet.
     */
    .notification-item {
      grid-template-columns: 44px minmax(0, 1fr) 90px;
    }

    .notification-side {
      width: 90px;
      min-width: 90px;
    }

    .notification-thumbnail {
      width: 72px;
      height: 56px;
    }

    .notification-avatar {
      width: 44px;
      height: 44px;
    }
  }

  @media (max-width: 650px) {
    .notifications-page {
      padding: 16px 12px 40px;
    }

    .notifications-layout {
      display: block;
    }

    .notification-sidebar {
      position: static;

      margin-bottom: 16px;
    }

    .notification-heading-card {
      padding: 17px;
    }

    .notification-heading-card h1 {
      font-size: 21px;
    }

    /*
     * On small screens:
     * avatar | content
     *
     * The right section moves underneath the text.
     */
    .notification-item {
      grid-template-columns: 44px minmax(0, 1fr);

      padding: 16px;
    }

    .notification-side {
      width: 100%;
      min-width: 0;

      grid-column: 2;

      flex-direction: row;
      align-items: center;
      justify-content: space-between;
    }

    .notification-time {
      width: auto;

      text-align: left;
    }

    .notification-thumbnail {
      width: 64px;
      height: 50px;
    }
  }
</style>
