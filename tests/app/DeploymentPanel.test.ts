import { computed, defineComponent, h, nextTick, onMounted, onUnmounted, ref, toRef, watch } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import type { KubeOpsDeployment } from "../../app/composables/useKubeOpsDeployments"

type DeploymentList = { deployments: KubeOpsDeployment[] }

const UButtonStub = defineComponent({
  name: "UButton",
  props: {
    label: { type: String, default: "" },
    loading: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ["click"],
  setup(props, { emit }) {
    return () => h("button", {
      disabled: props.disabled,
      "data-loading": String(props.loading),
      onClick: () => emit("click"),
    }, props.label)
  },
})

/** Creates a deployment fixture with the requested status and ID. */
function deployment(status: KubeOpsDeployment["status"], id = `${status}-deployment`): KubeOpsDeployment {
  return {
    id,
    workspaceId: "workspace-1",
    projectName: "IDE",
    repoUrl: "https://github.com/Velclaw/IDE",
    branch: "main",
    commitSha: "abc123",
    status,
    operation: "deploy",
    rollbackTargetId: null,
    url: null,
    customDomain: null,
    logs: [],
    error: null,
    createdAt: "2026-09-21T00:00:00Z",
    updatedAt: "2026-09-21T00:00:00Z",
  }
}

describe("DeploymentPanel", () => {
  let DeploymentPanel: typeof import("../../app/components/DeploymentPanel.vue").default
  let data: ReturnType<typeof ref<DeploymentList>>
  let refresh: ReturnType<typeof vi.fn>
  let action: ReturnType<typeof vi.fn>
  let wrapper: VueWrapper | undefined

  beforeAll(async () => {
    for (const [name, value] of Object.entries({ computed, onMounted, onUnmounted, ref, toRef, watch })) {
      vi.stubGlobal(name, value)
    }
    vi.stubGlobal("useKubeOpsDeployments", () => ({
      data,
      pending: ref(false),
      error: ref(null),
      refresh,
      action,
    }))
    DeploymentPanel = (await import("../../app/components/DeploymentPanel.vue")).default
  })

  beforeEach(() => {
    vi.useFakeTimers()
    data = ref({ deployments: [] })
    refresh = vi.fn().mockResolvedValue(undefined)
    action = vi.fn()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.useRealTimers()
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  /** Mounts the deployment panel and waits for its initial refresh. */
  async function render() {
    wrapper = mount(DeploymentPanel, {
      props: { workspaceId: "workspace-1" },
      global: { components: { UButton: UButtonStub } },
    })
    await flushPromises()
    return wrapper
  }

  /** Finds an action button by its visible label. */
  function actionButton(label: string) {
    return wrapper?.findAll("button").find(button => button.text() === label)
  }

  it.each([
    ["ready", "Rollback"],
    ["queued", "Cancel"],
    ["failed", "Retry"],
  ] as const)("shows only the appropriate action for a %s deployment", async (status, expectedLabel) => {
    data.value = { deployments: [deployment(status)] }
    await render()

    expect(actionButton(expectedLabel)).toBeDefined()
    for (const label of ["Rollback", "Cancel", "Retry"].filter(label => label !== expectedLabel)) {
      expect(actionButton(label)).toBeUndefined()
    }
  })

  it.each(["building", "waiting_approval", "cancelled"] as const)("does not offer an action while a deployment is %s", async status => {
    data.value = { deployments: [deployment(status)] }
    await render()

    expect(actionButton("Rollback")).toBeUndefined()
    expect(actionButton("Cancel")).toBeUndefined()
    expect(actionButton("Retry")).toBeUndefined()
  })

  it("runs rollback for the selected ready deployment and selects the returned deployment", async () => {
    const current = deployment("ready", "ready-deployment")
    const rollback = {
      ...deployment("building", "rollback-deployment"),
      operation: "rollback" as const,
      rollbackTargetId: current.id,
    }
    data.value = { deployments: [current] }
    action.mockResolvedValue({ deployment: rollback })
    refresh
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(async () => {
        data.value = { deployments: [current, rollback] }
      })
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(action).toHaveBeenCalledOnce()
    expect(action).toHaveBeenCalledWith("ready-deployment", "rollback")
    expect(refresh).toHaveBeenCalledTimes(2)
    expect(wrapper?.text()).toContain("rollback-deployment")
    const selectedRow = wrapper?.findAll("button").find(button => button.text().includes("rollback-deployment"))
    expect(selectedRow?.classes()).toContain("bg-violet-500/10")
  })

  it("rolls back the ready deployment selected from a multi-deployment list", async () => {
    const failed = deployment("failed", "failed-deployment")
    const ready = deployment("ready", "ready-deployment")
    data.value = { deployments: [failed, ready] }
    action.mockResolvedValue({ deployment: ready })
    await render()

    const readyRow = wrapper?.findAll("button").find(button => button.text().includes(ready.id))
    await readyRow?.trigger("click")
    await nextTick()

    expect(actionButton("Rollback")).toBeDefined()
    expect(actionButton("Retry")).toBeUndefined()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(action).toHaveBeenCalledOnce()
    expect(action).toHaveBeenCalledWith(ready.id, "rollback")
  })

  it("disables the rollback control while the action is pending", async () => {
    let resolveAction: (value: { deployment: KubeOpsDeployment }) => void = () => {}
    const actionResult = new Promise<{ deployment: KubeOpsDeployment }>(resolve => {
      resolveAction = resolve
    })
    const current = deployment("ready")
    data.value = { deployments: [current] }
    action.mockReturnValue(actionResult)
    await render()

    await actionButton("Rollback")?.trigger("click")
    await nextTick()

    expect(actionButton("Rollback")?.attributes("disabled")).toBeDefined()
    expect(actionButton("Rollback")?.attributes("data-loading")).toBe("true")

    resolveAction({ deployment: current })
    await flushPromises()
    expect(actionButton("Rollback")?.attributes("disabled")).toBeUndefined()
    expect(actionButton("Rollback")?.attributes("data-loading")).toBe("false")
  })

  it.each([
    [new Error("Rollback rejected"), "Rollback rejected"],
    ["unexpected failure", "Deployment action failed"],
  ])("shows action failures and restores the control", async (failure, expectedMessage) => {
    data.value = { deployments: [deployment("ready")] }
    action.mockRejectedValue(failure)
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(wrapper?.text()).toContain(expectedMessage)
    expect(refresh).toHaveBeenCalledOnce()
    expect(actionButton("Rollback")?.attributes("disabled")).toBeUndefined()
  })

  it("shows an action failure without hiding the selected deployment error", async () => {
    const current = {
      ...deployment("ready"),
      error: "Deployment health check failed",
    }
    data.value = { deployments: [current] }
    action.mockRejectedValue(new Error("Rollback window has expired"))
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(wrapper?.text()).toContain("Deployment health check failed")
    expect(wrapper?.text()).toContain("Rollback window has expired")
  })

  it("clears a previous rollback error when a later attempt succeeds", async () => {
    const current = deployment("ready")
    data.value = { deployments: [current] }
    action
      .mockRejectedValueOnce(new Error("Rollback temporarily unavailable"))
      .mockResolvedValueOnce({ deployment: current })
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()
    expect(wrapper?.text()).toContain("Rollback temporarily unavailable")

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(action).toHaveBeenCalledTimes(2)
    expect(wrapper?.text()).not.toContain("Rollback temporarily unavailable")
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it("refreshes safely when a successful rollback response omits a deployment", async () => {
    const current = deployment("ready")
    data.value = { deployments: [current] }
    action.mockResolvedValue({})
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(action).toHaveBeenCalledWith(current.id, "rollback")
    expect(refresh).toHaveBeenCalledTimes(2)
    expect(wrapper?.text()).toContain(current.id)
    expect(wrapper?.text()).not.toContain("Deployment action failed")
  })

  it("shows rollback and deployment failures together", async () => {
    const current = {
      ...deployment("ready"),
      error: "Deployment health check failed",
    }
    data.value = { deployments: [current] }
    action.mockRejectedValue(new Error("Rollback window has expired"))
    await render()

    await actionButton("Rollback")?.trigger("click")
    await flushPromises()

    expect(wrapper?.text()).toContain("Deployment health check failed")
    expect(wrapper?.text()).toContain("Rollback window has expired")
  })
})
