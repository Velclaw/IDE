export type KubeOpsDeployment = {
  id: string; workspaceId: string; projectName: string; repoUrl: string; branch: string; commitSha: string | null;
  status: "waiting_approval" | "queued" | "building" | "ready" | "failed" | "cancelled";
  operation: "deploy" | "rollback"; url: string | null; customDomain: string | null; logs: string[]; error: string | null;
  createdAt: string; updatedAt: string;
};
export function useKubeOpsDeployments(workspaceId: Ref<string>) {
  return useFetch<{ deployments: KubeOpsDeployment[] }>("/api/kubeops/deployments", {
    key: computed(() => `kubeops-deployments-${workspaceId.value}`),
    headers: computed(() => workspaceId.value ? { "x-kubeops-workspace": workspaceId.value } : {}),
    default: () => ({ deployments: [] }), server: true, immediate: false,
  });
}
