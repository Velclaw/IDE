import assert from "node:assert/strict"
import { after, beforeEach, test } from "node:test"

const originalGlobals = {
  computed: globalThis.computed,
  useFetch: globalThis.useFetch,
  $fetch: globalThis.$fetch,
}

let fetchSetup
let actionCalls
let actionResponse

globalThis.computed = getter => ({
  get value() {
    return getter()
  },
})

globalThis.useFetch = (url, options) => {
  fetchSetup = { url, options }
  return {
    data: { value: options.default() },
    pending: { value: false },
    error: { value: null },
    refresh: async () => {},
  }
}

globalThis.$fetch = async (url, options) => {
  actionCalls.push({ url, options })
  return actionResponse
}

const { useKubeOpsDeployments } = await import("../../app/composables/useKubeOpsDeployments.ts")

beforeEach(() => {
  fetchSetup = undefined
  actionCalls = []
  actionResponse = {
    deployment: {
      id: "rollback-2",
      operation: "rollback",
      rollbackTargetId: "deployment-1",
    },
  }
})

after(() => {
  Object.assign(globalThis, originalGlobals)
})

test("configures a lazy, server-side deployment list scoped to the workspace", () => {
  const workspaceId = { value: "workspace-a" }

  const deployments = useKubeOpsDeployments(workspaceId)

  assert.equal(fetchSetup.url, "/api/kubeops/deployments")
  assert.equal(fetchSetup.options.key.value, "kubeops-deployments-workspace-a")
  assert.deepEqual(fetchSetup.options.headers.value, { "x-kubeops-workspace": "workspace-a" })
  assert.deepEqual(fetchSetup.options.default(), { deployments: [] })
  assert.equal(fetchSetup.options.server, true)
  assert.equal(fetchSetup.options.immediate, false)
  assert.deepEqual(deployments.data.value, { deployments: [] })
})

test("keeps the cache key and request headers reactive when the workspace changes", () => {
  const workspaceId = { value: "workspace-a" }
  useKubeOpsDeployments(workspaceId)

  workspaceId.value = "workspace-b"

  assert.equal(fetchSetup.options.key.value, "kubeops-deployments-workspace-b")
  assert.deepEqual(fetchSetup.options.headers.value, { "x-kubeops-workspace": "workspace-b" })
})

test("omits the workspace header when no workspace is selected", () => {
  useKubeOpsDeployments({ value: "" })

  assert.deepEqual(fetchSetup.options.headers.value, {})
})

for (const actionName of ["cancel", "retry", "rollback"]) {
  test(`posts the ${actionName} action and returns the resulting deployment`, async () => {
    const deployments = useKubeOpsDeployments({ value: "workspace-a" })

    const result = await deployments.action("release/candidate 1", actionName)

    assert.deepEqual(actionCalls, [{
      url: "/api/kubeops/deployments/release%2Fcandidate%201/action",
      options: {
        method: "POST",
        headers: { "x-kubeops-workspace": "workspace-a" },
        body: { action: actionName },
      },
    }])
    assert.equal(result, actionResponse)
  })
}

test("uses the latest workspace when an action is dispatched", async () => {
  const workspaceId = { value: "workspace-a" }
  const deployments = useKubeOpsDeployments(workspaceId)
  workspaceId.value = "workspace-b"

  await deployments.action("deployment-1", "rollback")

  assert.deepEqual(actionCalls[0].options.headers, { "x-kubeops-workspace": "workspace-b" })
})
