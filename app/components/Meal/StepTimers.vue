<template>
  <ul v-if="durations.length" class="flex flex-wrap gap-2 print:hidden" aria-label="Timers">
    <li v-for="(duration, position) in durations" :key="position">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full font-medium tabular-nums ring-1"
        :class="[
          large ? 'px-5 py-3 text-xl' : 'px-3 py-1.5 text-sm',
          timerFor(position)
            ? 'bg-bay-900 text-white ring-bay-900'
            : 'bg-surface text-gray-800 ring-line-strong hover:bg-orange-50',
        ]"
        :aria-label="buttonLabel(duration, position)"
        @click="toggle(duration, position)"
      >
        <component :is="iconFor(position)" :class="large ? 'h-6 w-6' : 'h-4 w-4'" aria-hidden="true" />
        {{ textFor(duration, position) }}
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { BellRing, Pause, Timer } from '@lucide/vue';
import type { StepDuration } from '@/utils/durations';

const props = defineProps<{
  step: string;
  index: number;
  meal: { idMeal: string; strMeal: string };
  large?: boolean;
}>();

const { find, start, pause, resume, remaining } = useCookingTimers();
const durations = computed(() => findDurations(props.step));

const timerFor = (position: number) => find(props.meal.idMeal, props.index, position);

const textFor = (duration: StepDuration, position: number) => {
  const timer = timerFor(position);
  if (!timer) return duration.label;
  return timer.done ? 'Done' : formatCountdown(remaining(timer));
};
const iconFor = (position: number) => {
  const timer = timerFor(position);
  if (timer?.done) return BellRing;
  return timer && !timer.endsAt ? Pause : Timer;
};
const buttonLabel = (duration: StepDuration, position: number) => {
  const timer = timerFor(position);
  if (!timer) return `Start a timer for ${duration.label}`;
  if (timer.done) return `Timer for ${duration.label} is done`;
  const left = formatCountdown(remaining(timer));
  return timer.endsAt
    ? `Pause the timer for ${duration.label}, ${left} left`
    : `Resume the timer for ${duration.label}, ${left} left`;
};

const toggle = (duration: StepDuration, position: number) => {
  const timer = timerFor(position);
  if (!timer) {
    start({ ...duration, meal: props.meal.strMeal, mealId: props.meal.idMeal, step: props.index, position });
  } else if (timer.endsAt) {
    pause(timer);
  } else {
    resume(timer);
  }
};
</script>
