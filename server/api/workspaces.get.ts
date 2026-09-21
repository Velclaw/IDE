type Workspace = {
  id: string;
  name: string;
  repoUrl: string;
  defaultBranch: string;
  environment: string;
};

function readWorkspaces(): Workspace[] {
  const raw = process.env.VELCLAW_WORKSPACES_JSON;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Workspace =>
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.repoUrl === "string" &&
      typeof item.defaultBranch === "string" &&
      typeof item.environment === "string",
    );
  } catch {
    return [];
  }
}

export default defineEventHandler(() => ({
  version: 1,
  workspaces: readWorkspaces(),
}));
