export type EcosystemHealthState = "online" | "degraded" | "offline" | "unconfigured";

export type EcosystemService = {
  id: string;
  name: string;
  kind: "core" | "control-plane" | "docs";
  repo: string;
  url: string;
  health?: {
    state: EcosystemHealthState;
    status?: number;
    checkedAt: string;
  };
};

export function useEcosystem() {
  const config = useRuntimeConfig();
  return useFetch<{ name: string; version: number; services: EcosystemService[] }>(
    "/api/ecosystem",
    {
      baseURL: config.app.baseURL,
      key: "velclaw-ecosystem",
      default: () => ({ name: "Velclaw ecosystem", version: 1, services: [] }),
      server: true,
      lazy: true,
    },
  );
}
