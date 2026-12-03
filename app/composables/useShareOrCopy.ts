// Native share sheet where available (mostly phones), otherwise copies the link or text.
export const useShareOrCopy = () => {
  const { share, isSupported: canShare } = useShare();
  const { copy, copied } = useClipboard({ copiedDuring: 2000 });

  const shareOrCopy = async (data: { title: string; text?: string; url?: string }) => {
    if (!canShare.value) return copy(data.url ?? data.text ?? '');
    try {
      await share(data);
    } catch {
      // The user closed the share sheet.
    }
  };

  return { shareOrCopy, canShare, copied };
};
