import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

type TestEvent = {
  body?: { action?: string } | null
  headers?: Record<string, string>
  params?: { id?: string }
}

type HttpError = Error & {
  statusCode: number
  statusMessage: string
}

describe("KubeOps deployment action endpoint", () => {
  const originalUrl = process.env.KUBEOPS_URL
  const originalToken = process.env.KUBEOPS_CONTROL_PLANE_TOKEN
  const fetchMock = vi.fn<typeof fetch>()
  let handler: (event: TestEvent) => Promise<unknown>

  beforeAll(async () => {
    vi.stubGlobal("defineEventHandler", (candidate: typeof handler) => candidate)
    vi.stubGlobal("getRouterParam", (event: TestEvent, name: string) => event.params?.[name as "id"])
    vi.stubGlobal("readBody", async (event: TestEvent) => event.body)
    vi.stubGlobal("getHeader", (event: TestEvent, name: string) => event.headers?.[name])
    vi.stubGlobal("createError", (options: { statusCode: number, statusMessage: string }) =>
      Object.assign(new Error(options.statusMessage), options),
    )
    vi.stubGlobal("fetch", fetchMock)
    handler = (await import("../../server/api/kubeops/deployments/[id]/action.post")).default
  })

  beforeEach(() => {
    process.env.KUBEOPS_URL = "https://kubeops.example.test/"
    process.env.KUBEOPS_CONTROL_PLANE_TOKEN = "control-plane-token"
    fetchMock.mockReset()
  })

  afterAll(() => {
    if (originalUrl === undefined) delete process.env.KUBEOPS_URL
    else process.env.KUBEOPS_URL = originalUrl
    if (originalToken === undefined) delete process.env.KUBEOPS_CONTROL_PLANE_TOKEN
    else process.env.KUBEOPS_CONTROL_PLANE_TOKEN = originalToken
    vi.unstubAllGlobals()
  })

  it.each(["cancel", "retry", "rollback"])("forwards the %s action with the required authentication and workspace headers", async action => {
    const deployment = { id: "next-deployment", operation: action === "rollback" ? "rollback" : "deploy" }
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ deployment }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }))

    await expect(handler({
      params: { id: "deploy/with spaces" },
      body: { action },
      headers: { "x-kubeops-workspace": "  workspace-42  " },
    })).resolves.toEqual({ deployment })

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith(
      `https://kubeops.example.test/api/deployments/deploy%2Fwith%20spaces/${action}`,
      {
        method: "POST",
        headers: {
          authorization: "Bearer control-plane-token",
          "x-kubeops-workspace": "workspace-42",
          accept: "application/json",
        },
      },
    )
  })

  it("uses the default workspace when the request header is blank", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ deployment: { id: "deployment-1" } })))

    await handler({
      params: { id: "deployment-1" },
      body: { action: "rollback" },
      headers: { "x-kubeops-workspace": "   " },
    })

    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      headers: expect.objectContaining({ "x-kubeops-workspace": "default" }),
    }))
  })

  it.each([undefined, "", "delete", "ROLLBACK", " rollback "])("rejects unsupported action %j without contacting KubeOps", async action => {
    await expect(handler({
      params: { id: "deployment-1" },
      body: { action },
    })).rejects.toMatchObject<HttpError>({
      statusCode: 400,
      statusMessage: "Unsupported deployment action",
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([undefined, null])("rejects a %s request body without contacting KubeOps", async body => {
    await expect(handler({
      params: { id: "deployment-1" },
      body,
    })).rejects.toMatchObject<HttpError>({
      statusCode: 400,
      statusMessage: "Unsupported deployment action",
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects a missing deployment id without contacting KubeOps", async () => {
    await expect(handler({ body: { action: "rollback" } })).rejects.toMatchObject<HttpError>({
      statusCode: 400,
      statusMessage: "Deployment id is required",
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("preserves an upstream failure status and message", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: "No rollback target exists" }), {
      status: 409,
      headers: { "content-type": "application/json" },
    }))

    await expect(handler({
      params: { id: "deployment-1" },
      body: { action: "rollback" },
    })).rejects.toMatchObject<HttpError>({
      statusCode: 409,
      statusMessage: "No rollback target exists",
    })
  })

  it.each([
    { body: JSON.stringify({}), label: "missing" },
    { body: JSON.stringify({ error: "" }), label: "empty" },
  ])("uses the fallback message when the upstream error is $label", async ({ body }) => {
    fetchMock.mockResolvedValue(new Response(body, {
      status: 502,
      headers: { "content-type": "application/json" },
    }))

    await expect(handler({
      params: { id: "deployment-1" },
      body: { action: "rollback" },
    })).rejects.toMatchObject<HttpError>({
      statusCode: 502,
      statusMessage: "KubeOps action failed",
    })
  })

  it("returns a useful fallback when KubeOps sends invalid JSON", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 502 }))

    await expect(handler({
      params: { id: "deployment-1" },
      body: { action: "rollback" },
    })).rejects.toMatchObject<HttpError>({
      statusCode: 502,
      statusMessage: "Invalid KubeOps response",
    })
  })

  it.each(["KUBEOPS_URL", "KUBEOPS_CONTROL_PLANE_TOKEN"] as const)("fails closed when %s is missing", async variable => {
    if (variable === "KUBEOPS_URL") delete process.env.KUBEOPS_URL
    else delete process.env.KUBEOPS_CONTROL_PLANE_TOKEN

    await expect(handler({
      params: { id: "deployment-1" },
      body: { action: "rollback" },
    })).rejects.toMatchObject<HttpError>({
      statusCode: 503,
      statusMessage: "KubeOps is not configured",
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
