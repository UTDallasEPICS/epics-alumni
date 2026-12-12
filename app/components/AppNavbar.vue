<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, watch } from 'vue'

  const route = useRoute()

  const { isAdmin, refreshAdminAccess } = useAdminAccess()

  watch(
    () => route.fullPath,
    () => {
      void refreshAdminAccess()
    }
  )

  interface NotificationStatus {
    hasUnseen: boolean
    unseenCount: number
  }

  const { data: notificationStatus, refresh: refreshNotificationStatus } =
    await useFetch<NotificationStatus>('/api/notifications/status', {
      default: () => ({
        hasUnseen: false,
        unseenCount: 0,
      }),
    })

  const hasUnseenNotifications = computed(() => {
    return notificationStatus.value?.hasUnseen === true
  })

  async function handleNotificationUpdate() {
    await refreshNotificationStatus()
  }

  let pollTimer: number | undefined

  onMounted(() => {
    window.addEventListener('notifications-updated', handleNotificationUpdate)

    pollTimer = window.setInterval(() => {
      void refreshNotificationStatus()
    }, 15000)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('notifications-updated', handleNotificationUpdate)

    if (pollTimer) {
      window.clearInterval(pollTimer)
    }
  })
</script>

<template>
  <nav class="navbar">
    <div class="navbar-inner">
      <NuxtLink to="/" class="logo-link" aria-label="EPICS Home">
        <img src="/images/epics-logo.png" alt="EPICS logo" class="logo" />
      </NuxtLink>

      <div class="nav-icons">
        <NuxtLink to="/" class="nav-item" :class="{ active: route.path === '/' }" aria-label="Home">
          <span class="nav-icon-wrapper">
            <span class="material-symbols-outlined">home</span>
          </span>

          <span class="nav-label">Home</span>
        </NuxtLink>

        <NuxtLink
          to="/people"
          class="nav-item"
          :class="{ active: route.path.startsWith('/people') }"
          aria-label="People"
        >
          <span class="nav-icon-wrapper">
            <span class="material-symbols-outlined">group</span>
          </span>

          <span class="nav-label">People</span>
        </NuxtLink>

        <NuxtLink
          to="/projects"
          class="nav-item"
          :class="{ active: route.path.startsWith('/projects') }"
          aria-label="Projects"
        >
          <span class="nav-icon-wrapper">
            <span class="material-symbols-outlined">folder</span>
          </span>

          <span class="nav-label">Projects</span>
        </NuxtLink>

        <NuxtLink
          to="/notifications"
          class="nav-item"
          :class="{ active: route.path.startsWith('/notifications') }"
          aria-label="Notifications"
        >
          <span class="nav-icon-wrapper notification-icon-wrapper">
            <span class="material-symbols-outlined">notifications</span>

            <span
              v-if="hasUnseenNotifications"
              class="notification-dot"
              aria-label="New notifications"
            />
          </span>

          <span class="nav-label">Notifications</span>
        </NuxtLink>

        <NuxtLink
          to="/profile"
          class="nav-item"
          :class="{ active: route.path.startsWith('/profile') }"
          aria-label="Me"
        >
          <span class="nav-icon-wrapper">
            <span class="material-symbols-outlined">account_circle</span>
          </span>

          <span class="nav-label">Me</span>
        </NuxtLink>

        <NuxtLink
          v-if="isAdmin"
          to="/admin"
          class="nav-item"
          :class="{ active: route.path.startsWith('/admin') }"
          aria-label="Admin"
        >
          <span class="nav-icon-wrapper">
            <span class="material-symbols-outlined"> admin_panel_settings </span>
          </span>
          <span class="nav-label">Admin</span>
        </NuxtLink>
      </div>
    </div>
  </nav>
</template>

<style scoped>
  .navbar {
    position: sticky;
    top: 0;
    z-index: 50;

    width: 100%;
    height: 72px;

    background: #154734;

    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .navbar-inner {
    width: 100%;
    max-width: 1152px;
    height: 100%;

    display: flex;
    align-items: center;
    justify-content: space-between;

    box-sizing: border-box;

    margin: 0 auto;
    padding: 0 16px;
  }

  .logo-link {
    display: flex;
    align-items: center;

    flex-shrink: 0;

    text-decoration: none;
  }

  .logo {
    width: 100px;
    height: auto;

    display: block;
  }

  .nav-icons {
    height: 100%;

    display: flex;
    align-items: stretch;
    justify-content: flex-end;

    flex-shrink: 0;

    gap: 2px;
  }

  .nav-item {
    position: relative;

    width: 94px;
    height: 100%;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: 2px;

    box-sizing: border-box;

    color: #dfe9e4;

    text-decoration: none;

    transition:
      color 0.18s ease,
      background 0.18s ease;
  }

  .nav-item:hover {
    color: white;

    background: rgba(255, 255, 255, 0.055);
  }

  .nav-icon-wrapper {
    position: relative;

    display: flex;
    align-items: center;
    justify-content: center;

    height: 34px;
  }

  .material-symbols-outlined {
    font-size: 29px;
    line-height: 1;

    font-variation-settings:
      'FILL' 0,
      'wght' 400,
      'GRAD' 0,
      'opsz' 32;

    transition:
      color 0.18s ease,
      font-variation-settings 0.18s ease;
  }

  .nav-label {
    max-width: 88px;

    overflow: hidden;

    color: inherit;

    font-size: 11px;
    font-weight: 500;
    line-height: 1.1;

    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nav-item.active {
    color: #e9a23b;
  }

  .nav-item.active .material-symbols-outlined {
    font-variation-settings:
      'FILL' 1,
      'wght' 450,
      'GRAD' 0,
      'opsz' 32;
  }

  .nav-item.active::after {
    content: '';

    position: absolute;
    right: 12px;
    bottom: 0;
    left: 12px;

    height: 3px;

    border-radius: 3px 3px 0 0;

    background: #e9a23b;
  }

  .notification-icon-wrapper {
    position: relative;
  }

  .notification-dot {
    position: absolute;
    top: 1px;
    right: -3px;

    width: 9px;
    height: 9px;

    box-sizing: border-box;

    border: 2px solid #154734;
    border-radius: 50%;

    background: #df2b2b;
  }

  @media (max-width: 900px) {
    .navbar-inner {
      padding: 0 20px;
    }

    .nav-item {
      width: 82px;
    }

    .logo {
      width: 86px;
    }

    .material-symbols-outlined {
      font-size: 27px;
    }

    .nav-label {
      font-size: 10px;
    }
  }

  @media (max-width: 700px) {
    .navbar-inner {
      padding: 0 12px;
    }

    .nav-item {
      width: 68px;
    }

    .logo {
      width: 72px;
    }

    .material-symbols-outlined {
      font-size: 25px;
    }

    .nav-label {
      font-size: 9px;
    }

    .nav-item.active::after {
      right: 8px;
      left: 8px;
    }
  }

  @media (max-width: 500px) {
    .navbar {
      height: 64px;
    }

    .navbar-inner {
      padding: 0 7px;
    }

    .logo {
      width: 55px;
    }

    .nav-item {
      width: 54px;
    }

    .nav-icons {
      gap: 0;
    }

    .material-symbols-outlined {
      font-size: 23px;
    }

    .nav-label {
      max-width: 52px;

      font-size: 8px;
    }

    .nav-item.active::after {
      right: 5px;
      left: 5px;

      height: 2px;
    }
  }
</style>
