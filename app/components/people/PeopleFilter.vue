<script setup lang="ts">
  import type { PeopleType } from '#shared/people'

  const props = defineProps<{
    modelValue: PeopleType | 'all'
    sort: 'name_asc' | 'name_desc'
    search: string
  }>()

  const emit = defineEmits<{
    'update:modelValue': [value: PeopleType | 'all']
    'update:sort': [value: 'name_asc' | 'name_desc']
    'update:search': [value: string]
  }>()
</script>

<template>
  <div class="filter-row">
    <div class="filter-group">
      <label class="filter-label" for="profile-type"> Select Profile Type: </label>

      <select
        id="profile-type"
        class="filter-select"
        :value="props.modelValue"
        @change="
          emit(
            'update:modelValue',
            ($event.target as HTMLSelectElement).value as PeopleType | 'all'
          )
        "
      >
        <option value="all">All Profiles</option>
        <option value="alumni">Alumni</option>
        <option value="student">Current Students</option>
        <option value="mentor">Mentors</option>
        <option value="sponsor">Sponsors</option>
        <option value="community">Other Community</option>
      </select>
    </div>

    <div class="filter-group">
      <label class="filter-label" for="profile-sort"> Sort: </label>

      <select
        id="profile-sort"
        class="filter-select sort-select"
        :value="props.sort"
        @change="
          emit(
            'update:sort',
            ($event.target as HTMLSelectElement).value as 'name_asc' | 'name_desc'
          )
        "
      >
        <option value="name_asc">A to Z</option>
        <option value="name_desc">Z to A</option>
      </select>
    </div>

    <div class="search-wrap">
      <span class="material-symbols-outlined search-icon" aria-hidden="true"> search </span>

      <input
        class="search-input"
        type="search"
        :value="props.search"
        placeholder="Search name, year, major, company, or role..."
        aria-label="Search profiles"
        maxlength="120"
        @input="emit('update:search', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<style scoped>
  .filter-row {
    display: grid;
    grid-template-columns: auto auto minmax(260px, 1fr);
    align-items: end;
    gap: 18px;
  }

  .filter-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .filter-label {
    color: #2d342f;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
  }

  .filter-select {
    min-width: 160px;
    padding: 8px 34px 8px 11px;
    border: 1px solid #cfd5d1;
    border-radius: 7px;
    background: #ffffff;
    color: #26302b;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  .sort-select {
    min-width: 128px;
  }

  .filter-select:focus,
  .search-input:focus {
    border-color: #154734;
    outline: 2px solid rgb(21 71 52 / 10%);
    outline-offset: 1px;
  }

  .search-wrap {
    position: relative;
    width: 100%;
  }

  .search-icon {
    position: absolute;
    top: 50%;
    left: 13px;
    color: #7b8580;
    font-size: 20px;
    pointer-events: none;
    transform: translateY(-50%);
  }

  .search-input {
    width: 100%;
    min-height: 38px;
    padding: 8px 12px 8px 42px;
    border: 1px solid #cfd5d1;
    border-radius: 7px;
    background: #ffffff;
    color: #26302b;
    font: inherit;
    font-size: 14px;
  }

  .search-input::placeholder {
    color: #959d99;
  }

  @media (max-width: 900px) {
    .filter-row {
      grid-template-columns: 1fr 1fr;
    }

    .search-wrap {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 620px) {
    .filter-row {
      grid-template-columns: 1fr;
      align-items: stretch;
    }

    .filter-group {
      align-items: stretch;
      flex-direction: column;
      gap: 6px;
    }

    .filter-select,
    .sort-select {
      width: 100%;
      min-width: 0;
    }

    .search-wrap {
      grid-column: auto;
    }
  }
</style>
