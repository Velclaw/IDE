export type KubeOpsDeployment = {
  id: string; workspaceId: string; projectName: string; repoUrl: string; branch: string; commitSha: string | null;
  status: "waiting_approval" | "queued" | "building" | "ready" | "failed" | "cancelled";
  operation: "deploy" | "rollback"; rollbackTargetId: string | null; url: string | null; customDomain: string | null; logs: string[]; error: string | null;
  createdAt: string; updatedAt: string;
};

/**
 * Creates a lazy deployment list for a workspace and exposes operations for
 * cancelling, retrying, or rolling back its deployments.
 */
export function useKubeOpsDeployments(workspaceId: Ref<string>) {
  const config = useRuntimeConfig();
  const api = useIdeApi();
  const requestHeaders = computed(() => workspaceId.value ? { "x-kubeops-workspace": workspaceId.value } : {})
  const list = useFetch<{ deployments: KubeOpsDeployment[] }>("/api/kubeops/deployments", {
    baseURL: config.app.baseURL,
    key: computed(() => `kubeops-deployments-${workspaceId.value}`),
    headers: requestHeaders,
    default: () => ({ deployments: [] }),
    server: true,
    immediate: false,
  })

  /** Posts an action in the current workspace and returns the deployment response. */
  async function action(id: string, actionName: "cancel" | "retry" | "rollback") {
    return await api<{ deployment: KubeOpsDeployment }>("/api/kubeops/deployments/" + encodeURIComponent(id) + "/action", {
      method: "POST",
      headers: requestHeaders.value,
      body: { action: actionName },
    })
  }

  return { ...list, action }
}
