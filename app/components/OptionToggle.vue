<template>
  <fieldset class="inline-flex rounded-xl bg-surface p-1 text-sm shadow-xs ring-1 ring-line print:hidden">
    <legend class="sr-only">{{ legend }}</legend>
    <label
      v-for="option in options"
      :key="option.value"
      class="cursor-pointer rounded-lg px-2.5 py-1 font-medium text-gray-700 has-checked:bg-bay-900 has-checked:text-white dark:has-checked:bg-bay-600 has-focus-visible:ring-2 has-focus-visible:ring-orange-600"
    >
      <input v-model="selected" type="radio" :name="name" :value="option.value" class="sr-only" />
      {{ option.label }}
    </label>
  </fieldset>
</template>

<script setup lang="ts" generic="T extends string | number">
defineProps<{ legend: string; options: { value: T; label: string }[] }>();
const selected = defineModel<T>({ required: true });
const name = useId();
</script>
