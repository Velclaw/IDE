<script setup lang="ts">
import type { KubeOpsDeployment } from "~/composables/useKubeOpsDeployments"

const props = defineProps<{ workspaceId: string }>()
const { data, pending, error, refresh, action } = useKubeOpsDeployments(toRef(props, "workspaceId"))
const selectedId = ref("")
const actionPending = ref<"cancel" | "retry" | "rollback" | "">("")
const actionError = ref("")
const selected = computed(() => data.value?.deployments.find(item => item.id === selectedId.value) || data.value?.deployments[0])
watch(() => data.value?.deployments, items => {
  if (selectedId.value && !items?.some(item => item.id === selectedId.value)) selectedId.value = ""
  if (!selectedId.value && items?.length) selectedId.value = items[0].id
}, { immediate: true })

/** Returns the text color class for a deployment status. */
const statusClass = (status: KubeOpsDeployment["status"]) => ({
  ready: "text-emerald-400", failed: "text-red-400", building: "text-amber-400",
  queued: "text-amber-400", waiting_approval: "text-amber-400", cancelled: "text-white/40",
}[status] || "text-white/40")

const terminal = computed(() => !selected.value || ["ready", "failed", "cancelled"].includes(selected.value.status))
/**
 * Runs an action for the selected deployment. On success, selects any returned
 * deployment and refreshes the list; failures are shown in the panel.
 */
async function runAction(name: "cancel" | "retry" | "rollback") { if (!selected.value) return; actionPending.value = name; actionError.value = ""; try { const result = await action(selected.value.id, name); if (result.deployment) selectedId.value = result.deployment.id; await refresh() } catch (cause) { actionError.value = cause instanceof Error ? cause.message : "Deployment action failed" } finally { actionPending.value = "" } }
let timer: ReturnType<typeof setInterval> | undefined
onMounted(async () => { await refresh(); timer = setInterval(() => { if (!terminal.value) refresh() }, 3000) })
onUnmounted(() => timer && clearInterval(timer))
</script>

<template>
<section class="border-b border-violet-500/10 bg-[#09080f] px-4 py-3">
 <div class="flex flex-wrap items-center justify-between gap-3">
  <div class="flex items-center gap-3">
   <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Deployments</span>
   <span v-if="pending" class="font-mono text-[10px] text-white/40">SYNCING</span>
   <span v-else-if="error" class="font-mono text-[10px] text-red-400">UNAVAILABLE</span>
   <span v-else class="font-mono text-[10px] text-white/40">{{ data?.deployments.length || 0 }} recorded</span>
  </div>
  <UButton icon="i-lucide-refresh-cw" variant="ghost" size="xs" square class="rounded-none" :loading="pending" @click="refresh()" />
 </div>
 <div v-if="data?.deployments.length" class="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
  <div class="max-h-48 overflow-auto border border-violet-500/15">
   <button v-for="deployment in data.deployments" :key="deployment.id" class="block w-full border-b border-default px-3 py-2 text-left last:border-b-0 hover:bg-violet-500/5" :class="deployment.id === selected?.id ? 'bg-violet-500/10' : ''" @click="selectedId = deployment.id">
    <div class="flex items-center justify-between gap-2">
     <span class="truncate font-mono text-xs text-white/75">{{ deployment.projectName }}</span>
     <span class="font-mono text-[10px]" :class="statusClass(deployment.status)">{{ deployment.status }}</span>
    </div>
    <div class="mt-1 truncate font-mono text-[10px] text-white/40">{{ deployment.branch }} · {{ deployment.id }}</div>
   </button>
  </div>

  <div v-if="selected" class="border border-violet-500/15 p-3 font-mono text-[10px]">
   <div class="flex flex-wrap items-start justify-between gap-3">
    <div class="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
     <div><span class="text-white/40">REPOSITORY</span><div class="truncate text-white/75">{{ selected.repoUrl }}</div></div>
     <div><span class="text-white/40">UPDATED</span><div class="text-white/75">{{ selected.updatedAt }}</div></div>
     <div><span class="text-white/40">STATUS</span><div :class="statusClass(selected.status)">{{ selected.status }}</div></div>
     <div><span class="text-white/40">DEPLOYMENT</span><div class="truncate text-white/75">{{ selected.id }}</div></div>
    </div>
    <div class="flex shrink-0 gap-2">
     <UButton v-if="selected.status === 'ready'" label="Rollback" variant="ghost" size="xs" class="rounded-none text-violet-400" :loading="actionPending === 'rollback'" :disabled="!!actionPending" @click="runAction('rollback')" />
     <UButton v-if="selected.status === 'queued'" label="Cancel" variant="ghost" size="xs" class="rounded-none" :loading="actionPending === 'cancel'" :disabled="!!actionPending" @click="runAction('cancel')" />
     <UButton v-if="selected.status === 'failed'" label="Retry" variant="ghost" size="xs" class="rounded-none text-violet-400" :loading="actionPending === 'retry'" :disabled="!!actionPending" @click="runAction('retry')" />
    </div>
   </div>
   <a v-if="selected.url" :href="selected.url" target="_blank" rel="noreferrer" class="mt-3 inline-block text-violet-400 underline underline-offset-4">Open runtime</a>
   <pre v-if="selected.logs?.length" class="mt-3 max-h-40 overflow-auto border border-violet-500/15 bg-black/30 p-2 text-[10px] text-white/40">{{ selected.logs.join("\n") }}</pre>
   <div v-if="selected.error" class="mt-3 border border-red-500/30 p-2 text-red-400">{{ selected.error }}</div>
   <div v-if="actionError" class="mt-3 border border-red-500/30 p-2 text-red-400">{{ actionError }}</div>
  </div>
 </div>
</section>
</template>
