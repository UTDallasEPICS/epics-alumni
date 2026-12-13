<script setup lang="ts">
  const props = defineProps<{
    deleting: boolean
    error?: string
  }>()

  const emit = defineEmits<{
    cancel: []
    confirm: []
  }>()
</script>

<template>
  <Teleport to="body">
    <div class="delete-backdrop" @mousedown.self="emit('cancel')">
      <section class="delete-modal">
        <div class="delete-icon">
          <UIcon name="i-lucide-trash-2" />
        </div>

        <h2>Delete post?</h2>

        <p>Are you sure you want to delete this post? This action cannot be undone.</p>

        <p v-if="props.error" class="delete-error">
          {{ props.error }}
        </p>

        <div class="delete-actions">
          <button
            class="cancel-button"
            type="button"
            :disabled="props.deleting"
            @click="emit('cancel')"
          >
            Cancel
          </button>

          <button
            class="delete-button"
            type="button"
            :disabled="props.deleting"
            @click="emit('confirm')"
          >
            {{ props.deleting ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
  .delete-backdrop {
    position: fixed;
    inset: 0;

    z-index: 1300;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 20px;

    background: rgba(0, 0, 0, 0.55);
  }

  .delete-modal {
    width: 100%;
    max-width: 420px;

    padding: 28px;

    box-sizing: border-box;

    border-radius: 12px;

    background: white;

    text-align: center;

    box-shadow: 0 10px 35px rgba(0, 0, 0, 0.25);
  }

  .delete-icon {
    width: 50px;
    height: 50px;

    display: flex;
    align-items: center;
    justify-content: center;

    margin: 0 auto 14px;

    border-radius: 50%;

    background: #feeceb;

    color: #b42318;

    font-size: 23px;
  }

  h2 {
    margin: 0 0 8px;

    color: #222;

    font-size: 20px;
  }

  p {
    margin: 0;

    color: #666;

    font-size: 14px;
    line-height: 1.5;
  }

  .delete-error {
    margin-top: 12px;

    color: #b42318;
  }

  .delete-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;

    margin-top: 24px;
  }

  .delete-actions button {
    padding: 9px 18px;

    border-radius: 999px;

    font: inherit;
    font-size: 14px;
    font-weight: 700;

    cursor: pointer;
  }

  .cancel-button {
    border: 1px solid #bbb;

    background: white;

    color: #333;
  }

  .delete-button {
    border: 1px solid #b42318;

    background: #b42318;

    color: white;
  }

  button:disabled {
    opacity: 0.55;

    cursor: not-allowed;
  }
</style>
