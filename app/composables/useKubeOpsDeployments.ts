export type KubeOpsDeployment = {
  id: string; workspaceId: string; projectName: string; repoUrl: string; branch: string; commitSha: string | null;
  status: "waiting_approval" | "queued" | "building" | "ready" | "failed" | "cancelled";
  operation: "deploy" | "rollback"; rollbackTargetId: string | null; url: string | null; customDomain: string | null; logs: string[]; error: string | null;
  createdAt: string; updatedAt: string;
};

/**
 * Provides a lazily loaded deployment list and action client scoped to the
 * workspace identified by the reactive workspace id.
 */
export function useKubeOpsDeployments(workspaceId: Ref<string>) {
  const requestHeaders = computed(() => workspaceId.value ? { "x-kubeops-workspace": workspaceId.value } : {})
  const list = useFetch<{ deployments: KubeOpsDeployment[] }>("/api/kubeops/deployments", {
    key: computed(() => `kubeops-deployments-${workspaceId.value}`), headers: requestHeaders, default: () => ({ deployments: [] }), server: true, immediate: false,
  })

  /**
   * Requests a deployment action in the current workspace and returns the
   * proxy response containing the resulting deployment.
   */
  async function action(id: string, actionName: "cancel" | "retry" | "rollback") {
    return await $fetch<{ deployment: KubeOpsDeployment }>("/api/kubeops/deployments/" + encodeURIComponent(id) + "/action", { method: "POST", headers: requestHeaders.value, body: { action: actionName } })
  }

  return { ...list, action }
}