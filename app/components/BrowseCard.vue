<template>
  <article
    class="group relative flex flex-col overflow-hidden rounded-2xl bg-surface shadow-xs ring-1 ring-line transition-shadow duration-300 focus-within:ring-2 focus-within:ring-orange-600 hover:shadow-lg"
  >
    <img
      :src="image"
      alt=""
      loading="lazy"
      class="h-40 w-full object-contain p-4 transition-transform duration-300 motion-safe:group-hover:scale-105"
      @error="onImageError"
    />
    <div class="flex min-h-[3.5rem] items-center justify-between gap-2 border-t border-line-soft px-4 py-3">
      <component :is="headingTag" class="text-lg font-semibold leading-snug">
        <nuxt-link :to="to" class="after:absolute after:inset-0 focus:outline-hidden">{{ title }}</nuxt-link>
      </component>
      <button
        v-if="description"
        type="button"
        class="relative z-10 -mr-1.5 shrink-0 rounded-full p-1.5 text-gray-600 hover:bg-tint-soft hover:text-ink"
        :aria-label="`About ${title}`"
        @click="showInfo = true"
      >
        <Info class="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  </article>
  <Modal v-if="description" v-model:open="showInfo" :aria-labelledby="titleId" class="m-auto max-w-2xl">
    <div class="p-6">
      <h2 :id="titleId" class="mb-4 text-2xl font-bold">{{ title }}</h2>
      <p class="whitespace-pre-line text-gray-700">{{ description }}</p>
      <div class="mt-4 flex justify-end">
        <button
          type="button"
          class="rounded-lg bg-orange-700 px-4 py-2 font-semibold text-white shadow-md hover:bg-orange-800"
          @click="showInfo = false"
        >
          Close
        </button>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { Info } from '@lucide/vue';

const headingTag = useCardHeading();

defineProps<{
  title: string;
  image: string;
  description?: string | null;
  to: string;
}>();

const showInfo = ref(false);
const titleId = useId();
const { onImageError } = usePlaceholderImage();
</script>
