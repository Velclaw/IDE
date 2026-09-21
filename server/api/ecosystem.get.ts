type EcosystemService = {
  id: string;
  name: string;
  kind: "core" | "control-plane" | "docs";
  repo: string;
  url: string;
  healthUrl?: string;
};

const services: EcosystemService[] = [
  {
    id: "core",
    name: "Velclaw Core",
    kind: "core",
    repo: "Velclaw/VELCLAW",
    url: "https://github.com/Velclaw/VELCLAW",
    healthUrl: process.env.VELCLAW_CORE_URL
      ? `${process.env.VELCLAW_CORE_URL.replace(/\/$/, "")}/api/health`
      : undefined,
  },
  {
    id: "kubeops",
    name: "KubeOps",
    kind: "control-plane",
    repo: "Velclaw/nextjs-enterprise-boilerplate",
    url: process.env.KUBEOPS_URL || "https://github.com/Velclaw/nextjs-enterprise-boilerplate",
    healthUrl: process.env.KUBEOPS_URL
      ? `${process.env.KUBEOPS_URL.replace(/\/$/, "")}/api/health`
      : undefined,
  },
  {
    id: "docs",
    name: "Documentation",
    kind: "docs",
    repo: "Velclaw/docs",
    url: "https://docs.velclaw.ai",
  },
];

async function probe(url?: string) {
  if (!url) {
    return { state: "unconfigured" as const, checkedAt: new Date().toISOString() };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { accept: "application/json,text/plain;q=0.8" },
      cache: "no-store",
    });

    return {
      state: response.ok ? ("online" as const) : ("degraded" as const),
      status: response.status,
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      state: "offline" as const,
      checkedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default defineEventHandler(async () => {
  const results = await Promise.all(
    services.map(async service => ({
      ...service,
      health: await probe(service.healthUrl),
    })),
  );

  return {
    name: "Velclaw ecosystem",
    version: 1,
    services: results,
  };
});
