export type VelclawWorkspace = {
  id: string;
  name: string;
  repoUrl: string;
  defaultBranch: string;
  environment: string;
};

export function useWorkspaces() {
  const config = useRuntimeConfig();
  return useFetch<{ version: number; workspaces: VelclawWorkspace[] }>("/api/workspaces", {
    baseURL: config.app.baseURL,
    key: "velclaw-workspaces",
    default: () => ({ version: 1, workspaces: [] }),
    server: true,
  });
}
