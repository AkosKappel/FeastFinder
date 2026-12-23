<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lg"
    >
      Skip to content
    </a>
    <AppHeader class="print:hidden" />
    <p
      v-if="!online"
      role="status"
      class="flex items-center justify-center gap-2 bg-bay-800 px-4 py-2 text-center text-sm text-white print:hidden"
    >
      <WifiOff class="h-4 w-4 shrink-0" aria-hidden="true" />
      You are offline. Favourites still work; recipes load again when you are back online.
    </p>
    <!-- Short pages still fill the screen, so the footer starts below the fold. -->
    <main id="main" class="mb-10 min-h-[calc(100svh-8rem)] flex-1">
      <slot />
    </main>
    <AppFooter class="print:hidden" />
    <!-- Running timers stay in view on every page. -->
    <CookingTimers class="fixed right-4 bottom-4 z-40" />
    <CommandPalette />
  </div>
</template>

<script setup lang="ts">
import { WifiOff } from '@lucide/vue';

// Reload whatever failed while offline as soon as the connection is back. Only what failed: a refresh
// puts the page back in its loading state, which would reset a recipe someone is cooking from.
const online = useOnline();
const { payload } = useNuxtApp();
watch(online, isOnline => {
  if (isOnline) refreshNuxtData(Object.keys(payload._errors).filter(key => payload._errors[key]));
});

// One canonical address per page, without filters or paging in the query. Pages are folders on
// GitHub Pages, so the address ends with a slash.
const route = useRoute();
const { siteUrl } = useRuntimeConfig().public;
const canonicalUrl = computed(() => {
  const path = route.path.replace(/^\/|\/$/g, '');
  return siteUrl + (path ? `${path}/` : '');
});

useHead({
  titleTemplate: title => (title && title !== 'Feast Finder' ? `${title} · Feast Finder` : 'Feast Finder'),
  link: [{ rel: 'canonical', href: canonicalUrl }],
  meta: [{ property: 'og:url', content: canonicalUrl }],
});
</script>
