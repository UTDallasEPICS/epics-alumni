<script setup lang="ts">
  const route = useRoute()
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator />
    <div class="min-h-screen bg-white text-gray-900">
      <AppNavbar v-if="route.path !== '/login' && route.path !== '/login/'" />

      <main>
        <NuxtPage />
      </main>
    </div>
  </UApp>
</template>
