/** One page of a list, with the page number kept in the URL. A number past the end shows the last page. */
export const usePagination = <T>(items: MaybeRefOrGetter<T[]>, pageSize: MaybeRefOrGetter<number>) => {
  const param = useQueryParam('page');
  const totalPages = computed(() => Math.max(1, Math.ceil(toValue(items).length / toValue(pageSize))));
  const page = computed({
    get: () => Math.min(Math.max(1, Number.parseInt(param.value, 10) || 1), totalPages.value),
    set: next => (param.value = next > 1 ? String(next) : ''),
  });
  const pageItems = computed(() =>
    toValue(items).slice((page.value - 1) * toValue(pageSize), page.value * toValue(pageSize)),
  );

  return { page, totalPages, pageItems };
};
