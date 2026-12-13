<script setup lang="ts">
  const emit = defineEmits<{
    createPost: []
  }>()
</script>

<template>
  <aside class="community-card">
    <div class="community-title">
      <div class="community-icon">
        <UIcon name="i-lucide-users" />
      </div>

      <h2>Community</h2>
    </div>

    <p>
      Share updates, project milestones, opportunities, and alumni news with the EPICS community.
    </p>

    <button class="create-post-button" type="button" @click="emit('createPost')">
      <UIcon name="i-lucide-square-pen" />

      Create Post
    </button>
  </aside>
</template>

<style scoped>
  .community-card {
    position: sticky;
    top: 100px;

    display: flex;
    flex-direction: column;
    gap: 16px;

    padding: 22px;

    background: white;

    border: 1px solid #d6d6d6;
    border-radius: 12px;
  }

  .community-title {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .community-icon {
    width: 38px;
    height: 38px;

    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    border-radius: 10px;

    background: #edf6f1;

    color: #154734;

    font-size: 20px;
  }

  h2 {
    margin: 0;

    color: #154734;

    font-size: 20px;
    font-weight: 700;
  }

  p {
    margin: 0;

    color: #5f5f5f;

    font-size: 14px;
    line-height: 1.55;
  }

  .create-post-button {
    width: 100%;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    padding: 11px 15px;

    border: 0;
    border-radius: 8px;

    background: #154734;

    color: white;

    font: inherit;
    font-size: 14px;
    font-weight: 700;

    cursor: pointer;
  }

  .create-post-button:hover {
    background: #0f3929;
  }

  @media (max-width: 700px) {
    .community-card {
      position: static;

      margin-bottom: 18px;
    }

    .create-post-button {
      display: none;
    }
  }
</style>
