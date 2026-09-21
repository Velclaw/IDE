import assert from "node:assert/strict"
import { after, beforeEach, test } from "node:test"

const originalGlobals = {
  createError: globalThis.createError,
  defineEventHandler: globalThis.defineEventHandler,
  fetch: globalThis.fetch,
  getHeader: globalThis.getHeader,
  getRouterParam: globalThis.getRouterParam,
  readBody: globalThis.readBody,
}
const originalEnvironment = {
  url: process.env.KUBEOPS_URL,
  token: process.env.KUBEOPS_CONTROL_PLANE_TOKEN,
}

globalThis.createError = details => Object.assign(new Error(details.statusMessage), details)
globalThis.defineEventHandler = handler => handler
globalThis.getHeader = (event, name) => event.headers?.[name]
globalThis.getRouterParam = (event, name) => event.params?.[name]
globalThis.readBody = async event => event.body

const { default: handleAction } = await import("../../server/api/kubeops/deployments/[id]/action.post.ts")

let fetchCalls
let fetchResponse

beforeEach(() => {
  process.env.KUBEOPS_URL = "https://kubeops.example/"
  process.env.KUBEOPS_CONTROL_PLANE_TOKEN = "control-plane-token"
  fetchCalls = []
  fetchResponse = new Response(JSON.stringify({ deployment: { id: "rollback-2" } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url, options })
    return fetchResponse
  }
})

after(() => {
  Object.assign(globalThis, originalGlobals)
  if (originalEnvironment.url === undefined) delete process.env.KUBEOPS_URL
  else process.env.KUBEOPS_URL = originalEnvironment.url
  if (originalEnvironment.token === undefined) delete process.env.KUBEOPS_CONTROL_PLANE_TOKEN
  else process.env.KUBEOPS_CONTROL_PLANE_TOKEN = originalEnvironment.token
})

/** Creates an action request event with overridable route data. */
function event(options = {}) {
  const id = Object.hasOwn(options, "id") ? options.id : "deployment-1"
  const action = Object.hasOwn(options, "action") ? options.action : "rollback"
  const workspace = Object.hasOwn(options, "workspace") ? options.workspace : "workspace-a"
  return {
    params: { id },
    body: { action },
    headers: workspace === undefined ? {} : { "x-kubeops-workspace": workspace },
  }
}

test("forwards rollback to KubeOps and returns the created deployment", async () => {
  const result = await handleAction(event({ id: "release/candidate 1", workspace: "  workspace-a  " }))

  assert.deepEqual(result, { deployment: { id: "rollback-2" } })
  assert.deepEqual(fetchCalls, [{
    url: "https://kubeops.example/api/deployments/release%2Fcandidate%201/rollback",
    options: {
      method: "POST",
      headers: {
        authorization: "Bearer control-plane-token",
        "x-kubeops-workspace": "workspace-a",
        accept: "application/json",
      },
    },
  }])
})

for (const action of ["cancel", "retry", "rollback"]) {
  test(`accepts the ${action} action`, async () => {
    await handleAction(event({ action }))

    assert.equal(fetchCalls[0].url, `https://kubeops.example/api/deployments/deployment-1/${action}`)
  })
}

test("uses the default workspace when the header is absent or blank", async t => {
  for (const workspace of [undefined, "   "]) {
    await t.test(workspace === undefined ? "absent header" : "blank header", async () => {
      fetchCalls = []
      await handleAction(event({ workspace }))

      assert.equal(fetchCalls[0].options.headers["x-kubeops-workspace"], "default")
    })
  }
})

test("rejects a missing deployment id without contacting KubeOps", async () => {
  await assert.rejects(
    handleAction(event({ id: "" })),
    error => error.statusCode === 400 && error.statusMessage === "Deployment id is required",
  )
  assert.equal(fetchCalls.length, 0)
})

for (const action of [undefined, "", "redeploy"]) {
  test(`rejects unsupported action ${JSON.stringify(action)}`, async () => {
    await assert.rejects(
      handleAction(event({ action })),
      error => error.statusCode === 400 && error.statusMessage === "Unsupported deployment action",
    )
    assert.equal(fetchCalls.length, 0)
  })
}

test("preserves an error returned by KubeOps", async () => {
  fetchResponse = new Response(JSON.stringify({ error: "No earlier deployment is available" }), {
    status: 409,
    headers: { "content-type": "application/json" },
  })

  await assert.rejects(
    handleAction(event()),
    error => error.statusCode === 409 && error.statusMessage === "No earlier deployment is available",
  )
})

test("reports invalid upstream JSON without hiding the response status", async () => {
  fetchResponse = new Response("not-json", { status: 502 })

  await assert.rejects(
    handleAction(event()),
    error => error.statusCode === 502 && error.statusMessage === "Invalid KubeOps response",
  )
})

test("reports an unconfigured KubeOps client before making a request", async () => {
  delete process.env.KUBEOPS_CONTROL_PLANE_TOKEN

  await assert.rejects(
    handleAction(event()),
    error => error.statusCode === 503 && error.statusMessage === "KubeOps is not configured",
  )
  assert.equal(fetchCalls.length, 0)
})
