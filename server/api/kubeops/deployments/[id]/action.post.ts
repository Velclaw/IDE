function kubeopsConfig() {
  const baseUrl = process.env.KUBEOPS_URL?.replace(/\/$/, "")
  const token = process.env.KUBEOPS_CONTROL_PLANE_TOKEN
  if (!baseUrl || !token) throw createError({ statusCode: 503, statusMessage: "KubeOps is not configured" })
  return { baseUrl, token }
}

/**
 * Validates and proxies a deployment action to KubeOps. The workspace header
 * defaults to `default`; missing configuration, invalid input, and upstream
 * failures are returned as HTTP errors.
 */
export default defineEventHandler(async event => {
  const { baseUrl, token } = kubeopsConfig()
  const id = getRouterParam(event, "id")
  const input = await readBody<{ action?: string }>(event)
  const action = input?.action
  if (!id) throw createError({ statusCode: 400, statusMessage: "Deployment id is required" })
  if (action !== "cancel" && action !== "retry" && action !== "rollback") throw createError({ statusCode: 400, statusMessage: "Unsupported deployment action" })

  const workspaceId = getHeader(event, "x-kubeops-workspace")?.trim() || "default"
  const response = await fetch(`${baseUrl}/api/deployments/${encodeURIComponent(id)}/${action}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "x-kubeops-workspace": workspaceId, accept: "application/json" },
  })
  const body = await response.json().catch(() => ({ error: "Invalid KubeOps response" }))
  if (!response.ok) throw createError({ statusCode: response.status, statusMessage: body.error || "KubeOps action failed" })
  return body
})