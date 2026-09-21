import { computed, ref } from "vue"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

describe("useKubeOpsDeployments", () => {
  const useFetchResult = {
    data: ref({ deployments: [] }),
    pending: ref(false),
    error: ref(null),
    refresh: vi.fn(),
  }
  const useFetchMock = vi.fn(() => useFetchResult)
  const apiMock = vi.fn()
  let useKubeOpsDeployments: typeof import("../../app/composables/useKubeOpsDeployments").useKubeOpsDeployments

  beforeAll(async () => {
    vi.stubGlobal("computed", computed)
    vi.stubGlobal("useFetch", useFetchMock)
    vi.stubGlobal("useRuntimeConfig", () => ({ app: { baseURL: "/ide/" } }))
    vi.stubGlobal("useIdeApi", () => apiMock)
    useKubeOpsDeployments = (await import("../../app/composables/useKubeOpsDeployments")).useKubeOpsDeployments
  })

  beforeEach(() => {
    useFetchMock.mockClear()
    apiMock.mockReset()
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it("configures a lazy server-side deployment list with reactive key and workspace headers", () => {
    const workspaceId = ref("workspace-a")

    expect(useKubeOpsDeployments(workspaceId)).toMatchObject(useFetchResult)
    expect(useFetchMock).toHaveBeenCalledOnce()
    const [url, options] = useFetchMock.mock.calls[0]
    expect(url).toBe("/api/kubeops/deployments")
    expect(options).toMatchObject({ baseURL: "/ide/", server: true, immediate: false })
    expect(options.default()).toEqual({ deployments: [] })
    expect(options.key.value).toBe("kubeops-deployments-workspace-a")
    expect(options.headers.value).toEqual({ "x-kubeops-workspace": "workspace-a" })

    workspaceId.value = "workspace-b"
    expect(options.key.value).toBe("kubeops-deployments-workspace-b")
    expect(options.headers.value).toEqual({ "x-kubeops-workspace": "workspace-b" })
  })

  it("omits the workspace header when no workspace is selected", () => {
    useKubeOpsDeployments(ref(""))

    const [, options] = useFetchMock.mock.calls[0]
    expect(options.headers.value).toEqual({})
  })

  it.each(["cancel", "retry", "rollback"] as const)("posts the %s action and returns the deployment response", async actionName => {
    const workspaceId = ref("workspace-a")
    const expected = { deployment: { id: "next-deployment" } }
    apiMock.mockResolvedValue(expected)
    const deployments = useKubeOpsDeployments(workspaceId)

    await expect(deployments.action("deploy/with spaces", actionName)).resolves.toBe(expected)
    expect(apiMock).toHaveBeenCalledWith(
      "/api/kubeops/deployments/deploy%2Fwith%20spaces/action",
      {
        method: "POST",
        headers: { "x-kubeops-workspace": "workspace-a" },
        body: { action: actionName },
      },
    )
  })

  it("uses the latest workspace when an action is triggered", async () => {
    const workspaceId = ref("workspace-a")
    apiMock.mockResolvedValue({ deployment: { id: "rollback-deployment" } })
    const deployments = useKubeOpsDeployments(workspaceId)
    workspaceId.value = "workspace-b"

    await deployments.action("deployment-1", "rollback")

    expect(apiMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      headers: { "x-kubeops-workspace": "workspace-b" },
    }))
  })

  it("omits the workspace header when the workspace is cleared before an action", async () => {
    const workspaceId = ref("workspace-a")
    apiMock.mockResolvedValue({ deployment: { id: "rollback-deployment" } })
    const deployments = useKubeOpsDeployments(workspaceId)
    workspaceId.value = ""

    await deployments.action("deployment-1", "rollback")

    expect(apiMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      headers: {},
    }))
  })
})
