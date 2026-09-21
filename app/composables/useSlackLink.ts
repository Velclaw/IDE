import type { SlackLinkSummary } from "#shared/types/slack-link";

export function useSlackLink() {
  const toast = useToast();
  const config = useRuntimeConfig();

  const { data, pending, error, refresh } = useFetch<SlackLinkSummary>("/api/slack/link", {
    baseURL: config.app.baseURL,
    server: false,
    ...payloadCacheOptions,
  });

  const api = useIdeApi();

  const isLinked = computed(() => data.value?.linked === true);
  const pendingCode = computed(() => data.value?.pendingCode);
  const generating = ref(false);

  async function generateLinkCode() {
    generating.value = true;
    try {
      await api("/api/slack/link/code", { method: "POST" });
      await refresh();
      toast.add({
        title: "Link code ready",
        description: "Send it to @V in Slack to finish linking.",
        color: "success",
        icon: "i-lucide-link",
      });
    }
    catch (cause) {
      toast.add({
        title: "Could not generate code",
        description: cause instanceof Error ? cause.message : "Try again.",
        color: "error",
        icon: "i-lucide-alert-circle",
      });
    }
    finally {
      generating.value = false;
    }
  }

  async function unlinkSlack() {
    await api("/api/slack/link", { method: "DELETE" });
    await refresh();
  }

  return {
    data,
    pending,
    error,
    refresh,
    isLinked,
    pendingCode,
    generating,
    generateLinkCode,
    unlinkSlack,
  };
}
