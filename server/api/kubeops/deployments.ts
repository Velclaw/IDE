function kubeopsConfig() {
  const baseUrl = process.env.KUBEOPS_URL?.replace(/\/$/, "");
  const token = process.env.KUBEOPS_CONTROL_PLANE_TOKEN;
  if (!baseUrl || !token) {
    throw createError({ statusCode: 503, statusMessage: "KubeOps is not configured" });
  }
  return { baseUrl, token };
}

export default defineEventHandler(async event => {
  const { baseUrl, token } = kubeopsConfig();
  const workspaceId = getHeader(event, "x-kubeops-workspace")?.trim() || "default";

  if (event.method === "GET") {
    const response = await fetch(`${baseUrl}/api/deployments`, {
      headers: {
        authorization: `Bearer ${token}`,
        "x-kubeops-workspace": workspaceId,
        accept: "application/json",
      },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({ error: "Invalid KubeOps response" }));
    if (!response.ok) throw createError({ statusCode: response.status, statusMessage: body.error || "KubeOps request failed" });
    return body;
  }

  if (event.method === "POST") {
    const payload = await readBody(event);
    const response = await fetch(`${baseUrl}/api/deployments`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "x-kubeops-workspace": workspaceId,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({ error: "Invalid KubeOps response" }));
    if (!response.ok) throw createError({ statusCode: response.status, statusMessage: body.error || "KubeOps request failed" });
    return body;
  }

  throw createError({ statusCode: 405, statusMessage: "Method not allowed" });
});
