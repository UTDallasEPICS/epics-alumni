<script setup lang="ts">
  const props = defineProps<{
    firstName: string
    lastName: string
    email: string
    emailError?: string
  }>()

  const emit = defineEmits<{
    back: []
    next: []
    'update:firstName': [value: string]
    'update:lastName': [value: string]
    'update:email': [value: string]
    'clear-email-error': []
  }>()

  function updateEmail(value: string) {
    emit('update:email', value)

    if (props.emailError) {
      emit('clear-email-error')
    }
  }
</script>

<template>
  <div class="step">
    <div class="form-grid">
      <div class="field">
        <label for="first-name">First name</label>

        <input
          id="first-name"
          :value="firstName"
          type="text"
          placeholder="First name"
          autocomplete="given-name"
          @input="emit('update:firstName', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field">
        <label for="last-name">Last name</label>

        <input
          id="last-name"
          :value="lastName"
          type="text"
          placeholder="Last name"
          autocomplete="family-name"
          @input="emit('update:lastName', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="field full-width">
        <label for="email">Email address</label>

        <input
          id="email"
          :value="email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          :class="{ 'input-error': emailError }"
          @input="updateEmail(($event.target as HTMLInputElement).value)"
        />

        <p class="email-helper" :class="{ 'email-error': emailError }">
          {{ emailError || "We'll send a verification code to this email." }}
        </p>
      </div>
    </div>

    <div class="button-row">
      <button type="button" class="secondary-button" @click="emit('back')">
        <span class="material-symbols-outlined"> arrow_back </span>

        Back
      </button>

      <button type="button" class="primary-button" @click="emit('next')">
        Continue

        <span class="material-symbols-outlined"> arrow_forward </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .step {
    display: flex;
    flex-direction: column;

    gap: 26px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    gap: 18px;
  }

  .field {
    display: flex;
    flex-direction: column;

    gap: 7px;
  }

  .full-width {
    grid-column: 1 / -1;
  }

  .field label {
    color: #202823;

    font-size: 14px;
    font-weight: 600;
  }

  .field input {
    width: 100%;
    height: 48px;

    padding: 13px 14px;

    border: 1.5px solid #c7cfcb;
    border-radius: 10px;

    background-color: white;
    color: #202823;

    font: inherit;

    outline: none;
  }

  .field input:focus {
    border-color: #154734;

    box-shadow: 0 0 0 3px rgb(21 71 52 / 10%);
  }

  .field input::placeholder {
    color: #929b96;
  }

  .field input.input-error {
    border-color: #b42318;
  }

  .field input.input-error:focus {
    border-color: #b42318;

    box-shadow: 0 0 0 3px rgb(180 35 24 / 10%);
  }

  .email-helper {
    margin: 0;

    color: #737d77;

    font-size: 12px;
    line-height: 1.4;
  }

  .email-error {
    color: #b42318;

    font-weight: 600;
  }

  .button-row {
    display: flex;

    gap: 12px;
  }

  .primary-button,
  .secondary-button {
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    gap: 8px;

    border-radius: 12px;

    font-size: 16px;
    font-weight: 600;

    cursor: pointer;
  }

  .primary-button {
    flex: 1;

    border: none;

    background-color: #154734;
    color: white;
  }

  .primary-button:hover {
    background-color: #1d5a43;
  }

  .secondary-button {
    padding: 0 20px;

    border: 1px solid #ccd5d0;

    background-color: white;
    color: #154734;
  }

  .secondary-button:hover {
    background-color: #f3f6f4;
  }

  @media (max-width: 560px) {
    .form-grid {
      grid-template-columns: 1fr;
    }

    .full-width {
      grid-column: auto;
    }

    .button-row {
      flex-direction: column-reverse;
    }

    .secondary-button {
      width: 100%;
    }
  }
</style>
