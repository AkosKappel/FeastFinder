<template>
  <OptionToggle v-model="units" legend="Units" :options="options" />
</template>

<script setup lang="ts">
import type { UnitSystem } from '@/utils/units';

const units = useUnitSystem();

const options: { value: UnitSystem; label: string }[] = [
  { value: 'original', label: 'As written' },
  { value: 'metric', label: 'Metric' },
  { value: 'us', label: 'US' },
];
</script>
