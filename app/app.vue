<script setup lang="ts">
  const route = useRoute()

  const hideNavbar = computed(() => {
    const path = route.path.replace(/\/$/, '') || '/'

    return path === '/login' || path === '/create-account'
  })
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator />

    <div class="min-h-screen bg-white text-gray-900">
      <AppNavbar v-if="!hideNavbar" />

      <main>
        <NuxtPage />
      </main>
    </div>
  </UApp>
</template>
