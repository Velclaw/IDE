export type KubeOpsDeployment = {
  id: string; workspaceId: string; projectName: string; repoUrl: string; branch: string; commitSha: string | null;
  status: "waiting_approval" | "queued" | "building" | "ready" | "failed" | "cancelled";
  operation: "deploy" | "rollback"; rollbackTargetId: string | null; url: string | null; customDomain: string | null; logs: string[]; error: string | null;
  createdAt: string; updatedAt: string;
};

export function useKubeOpsDeployments(workspaceId: Ref<string>) {
  const requestHeaders = computed(() => workspaceId.value ? { "x-kubeops-workspace": workspaceId.value } : {})
  const list = useFetch<{ deployments: KubeOpsDeployment[] }>("/api/kubeops/deployments", {
    key: computed(() => `kubeops-deployments-${workspaceId.value}`), headers: requestHeaders, default: () => ({ deployments: [] }), server: true, immediate: false,
  })

  async function action(id: string, actionName: "cancel" | "retry" | "rollback") {
    return await $fetch<{ deployment: KubeOpsDeployment }>("/api/kubeops/deployments/" + encodeURIComponent(id) + "/action", { method: "POST", headers: requestHeaders.value, body: { action: actionName } })
  }

  return { ...list, action }
}