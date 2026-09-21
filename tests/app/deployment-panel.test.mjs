import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import ts from "typescript"
import * as vue from "vue"
import { compileScript, parse } from "vue/compiler-sfc"

const componentUrl = new URL("../../app/components/DeploymentPanel.vue", import.meta.url)

/** Loads the component script with a stubbed deployment composable. */
async function loadComponent(useKubeOpsDeployments) {
  const source = await readFile(componentUrl, "utf8")
  const { descriptor, errors } = parse(source, { filename: componentUrl.pathname })
  assert.deepEqual(errors, [])

  const compiled = compileScript(descriptor, { id: "deployment-panel-test", inlineTemplate: true })
  const javascript = ts.transpileModule(compiled.content, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: componentUrl.pathname,
  }).outputText
  const module = { exports: {} }
  const require = name => {
    if (name === "vue") return { ...vue, resolveComponent: componentName => componentName }
    throw new Error(`Unexpected component dependency: ${name}`)
  }
  const evaluate = new Function(
    "require",
    "module",
    "exports",
    "useKubeOpsDeployments",
    "toRef",
    "ref",
    "computed",
    "watch",
    "onMounted",
    "onUnmounted",
    javascript,
  )
  evaluate(
    require,
    module,
    module.exports,
    useKubeOpsDeployments,
    vue.toRef,
    vue.ref,
    vue.computed,
    vue.watch,
    () => {},
    () => {},
  )
  return module.exports.default
}

/** Creates a ready deployment fixture with optional overrides. */
function deployment(overrides = {}) {
  return {
    id: "deployment-1",
    workspaceId: "workspace-a",
    projectName: "IDE",
    repoUrl: "https://github.com/Velclaw/IDE",
    branch: "main",
    commitSha: "abc123",
    status: "ready",
    operation: "deploy",
    rollbackTargetId: null,
    url: "https://ide.example",
    customDomain: null,
    logs: [],
    error: null,
    createdAt: "2026-09-21T00:00:00Z",
    updatedAt: "2026-09-21T00:01:00Z",
    ...overrides,
  }
}

/** Renders the panel script with controlled deployment dependencies. */
async function renderPanel({ deployments, action, refresh = async () => {} }) {
  const component = await loadComponent(() => ({
    data: vue.ref({ deployments }),
    pending: vue.ref(false),
    error: vue.ref(null),
    refresh,
    action,
  }))
  const render = component.setup({ workspaceId: "workspace-a" })
  return () => render({}, [])
}

/** Visits each node in a rendered vnode tree. */
function visit(vnode, callback) {
  if (!vnode || typeof vnode !== "object") return
  callback(vnode)
  if (Array.isArray(vnode.children)) {
    for (const child of vnode.children) visit(child, callback)
  }
}

/** Finds a rendered button by label. */
function findButton(vnode, label) {
  let result
  visit(vnode, child => {
    if (child.props?.label === label) result = child
  })
  return result
}

/** Collects text from a rendered vnode tree. */
function renderedText(vnode) {
  const text = []
  visit(vnode, child => {
    if (typeof child.children === "string") text.push(child.children)
  })
  return text.join(" ")
}

test("shows rollback only for a ready deployment", async () => {
  const render = await renderPanel({ deployments: [deployment()], action: async () => ({}) })

  const vnode = render()

  assert.ok(findButton(vnode, "Rollback"))
  assert.equal(findButton(vnode, "Cancel"), undefined)
  assert.equal(findButton(vnode, "Retry"), undefined)
})

test("keeps status-specific controls mutually exclusive", async t => {
  for (const [status, expectedLabel] of [["queued", "Cancel"], ["failed", "Retry"]]) {
    await t.test(status, async () => {
      const render = await renderPanel({
        deployments: [deployment({ status })],
        action: async () => ({}),
      })
      const vnode = render()

      assert.ok(findButton(vnode, expectedLabel))
      assert.equal(findButton(vnode, "Rollback"), undefined)
    })
  }
})

test("dispatches rollback, disables controls while pending, and selects its result", async () => {
  const calls = []
  let resolveAction
  const actionResult = new Promise(resolve => { resolveAction = resolve })
  const deployments = [deployment()]
  const render = await renderPanel({
    deployments,
    action: async (...args) => {
      calls.push(args)
      return actionResult
    },
    refresh: async () => {
      deployments.unshift(deployment({
        id: "rollback-2",
        operation: "rollback",
        rollbackTargetId: "deployment-1",
      }))
    },
  })

  const pendingAction = findButton(render(), "Rollback").props.onClick()

  assert.deepEqual(calls, [["deployment-1", "rollback"]])
  assert.equal(findButton(render(), "Rollback").props.loading, true)
  assert.equal(findButton(render(), "Rollback").props.disabled, true)

  resolveAction({ deployment: deployment({ id: "rollback-2", operation: "rollback", rollbackTargetId: "deployment-1" }) })
  await pendingAction

  assert.match(renderedText(render()), /rollback-2/)
  assert.equal(findButton(render(), "Rollback").props.loading, false)
  assert.equal(findButton(render(), "Rollback").props.disabled, false)
})

test("shows an action error and restores the rollback control after failure", async () => {
  const render = await renderPanel({
    deployments: [deployment()],
    action: async () => { throw new Error("Rollback window has expired") },
  })

  await findButton(render(), "Rollback").props.onClick()

  assert.match(renderedText(render()), /Rollback window has expired/)
  assert.equal(findButton(render(), "Rollback").props.loading, false)
  assert.equal(findButton(render(), "Rollback").props.disabled, false)
})

test("uses a stable fallback message for non-Error action failures", async () => {
  const render = await renderPanel({
    deployments: [deployment()],
    action: async () => { throw "unstructured failure" },
  })

  await findButton(render(), "Rollback").props.onClick()

  assert.match(renderedText(render()), /Deployment action failed/)
})
