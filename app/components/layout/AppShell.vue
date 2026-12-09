<template>
  <div class="app-shell">
    <slot />
  </div>
</template>

<style scoped>
  .app-shell {
    width: 100%;
    max-width: 1100px;

    margin-right: auto;
    margin-left: auto;

    padding-right: 24px;
    padding-left: 24px;

    box-sizing: border-box;
  }

  @media (max-width: 760px) {
    .app-shell {
      padding-right: 18px;
      padding-left: 18px;
    }
  }

  @media (max-width: 480px) {
    .app-shell {
      padding-right: 14px;
      padding-left: 14px;
    }
  }
</style>
