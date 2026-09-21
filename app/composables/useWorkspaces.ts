export type VelclawWorkspace = {
  id: string;
  name: string;
  repoUrl: string;
  defaultBranch: string;
  environment: string;
};

export function useWorkspaces() {
  return useFetch<{ version: number; workspaces: VelclawWorkspace[] }>("/api/workspaces", {
    key: "velclaw-workspaces",
    default: () => ({ version: 1, workspaces: [] }),
    server: true,
  });
}
