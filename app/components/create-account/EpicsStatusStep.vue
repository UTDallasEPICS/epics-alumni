<script setup lang="ts">
  const props = defineProps<{
    modelValue: boolean | null
  }>()

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
    next: []
  }>()

  function choose(value: boolean) {
    emit('update:modelValue', value)
  }

  function continueToNextStep() {
    if (props.modelValue === null) {
      return
    }

    emit('next')
  }
</script>

<template>
  <div class="step">
    <div class="choice-grid">
      <button
        type="button"
        class="choice-card"
        :class="{ selected: modelValue === true }"
        @click="choose(true)"
      >
        <span class="material-symbols-outlined choice-icon"> school </span>

        <span class="choice-title"> Yes </span>

        <span class="choice-description"> I am currently or was previously an EPICS student. </span>
      </button>

      <button
        type="button"
        class="choice-card"
        :class="{ selected: modelValue === false }"
        @click="choose(false)"
      >
        <span class="material-symbols-outlined choice-icon"> person </span>

        <span class="choice-title"> No </span>

        <span class="choice-description"> I have not participated in EPICS as a student. </span>
      </button>
    </div>

    <button
      type="button"
      class="primary-button"
      :disabled="modelValue === null"
      @click="continueToNextStep"
    >
      Continue

      <span class="material-symbols-outlined"> arrow_forward </span>
    </button>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .choice-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .choice-card {
    min-height: 180px;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    gap: 8px;

    padding: 22px 18px;

    background-color: white;
    color: #66716b;

    border: 1px solid #ccd5d0;
    border-radius: 14px;

    text-align: center;

    cursor: pointer;

    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .choice-card:hover {
    border-color: #154734;
  }

  .choice-card.selected {
    background-color: #edf5f1;
    border-color: #154734;
    color: #154734;

    box-shadow: 0 0 0 3px rgba(21, 71, 52, 0.08);
  }

  .choice-icon {
    height: 36px;

    display: flex;
    align-items: center;
    justify-content: center;

    font-size: 32px;
  }

  .choice-title {
    height: 26px;

    display: flex;
    align-items: center;
    justify-content: center;

    font-size: 18px;
    font-weight: 700;
  }

  .choice-description {
    max-width: 190px;
    min-height: 42px;

    display: flex;
    align-items: flex-start;
    justify-content: center;

    color: #66716b;

    font-size: 13px;
    line-height: 1.5;
  }

  .primary-button {
    width: 100%;
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    border: none;
    border-radius: 12px;

    background-color: #154734;
    color: white;

    font-size: 16px;
    font-weight: 600;

    cursor: pointer;
  }

  .primary-button:hover:not(:disabled) {
    background-color: #1d5a43;
  }

  .primary-button:disabled {
    background-color: #aeb9b3;

    cursor: not-allowed;
  }

  @media (max-width: 600px) {
    .choice-grid {
      grid-template-columns: 1fr;
    }

    .choice-card {
      min-height: 145px;
    }
  }
</style>
