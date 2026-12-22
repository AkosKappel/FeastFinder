<template>
  <!-- Native modal dialog: focus trap, Escape to close and focus return come from the browser.
       closedby gives light dismiss where supported; the click on the backdrop covers Safari.
       cancel fires as Escape or light dismiss starts, so `open` is false before the dialog hides:
       the close event only arrives a task later, and a quick Ctrl+K in between toggled the stale state. -->
  <dialog
    ref="dialog"
    closedby="any"
    class="w-[calc(100%-2rem)] rounded-xl bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    @cancel="open = false"
    @close="open = false"
    @click.self="open = false"
  >
    <slot></slot>
  </dialog>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true });
const dialog = useTemplateRef<HTMLDialogElement>('dialog');

watch(open, isOpen => (isOpen ? dialog.value?.showModal() : dialog.value?.close()));
</script>
