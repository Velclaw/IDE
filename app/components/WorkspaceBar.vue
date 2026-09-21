<script setup lang="ts">
import type { VelclawWorkspace } from "~/composables/useWorkspaces";

const { data, pending } = useWorkspaces();
const selectedId = useState<string>("velclaw-workspace-id", () => "");

const selected = computed(() => data.value?.workspaces.find(item => item.id === selectedId.value));
watch(
  () => data.value?.workspaces,
  workspaces => {
    if (!selectedId.value && workspaces?.length) selectedId.value = workspaces[0].id;
  },
  { immediate: true },
);

const deployPending = ref(false);
const deployError = ref("");
const deployedId = ref("");

async function deploy() {
  if (!selected.value) return;
  deployPending.value = true;
  deployError.value = "";
  deployedId.value = "";
  try {
    const result = await $fetch<{ deployment: { id: string } }>("/api/kubeops/deployments", {
      method: "POST",
      headers: { "x-kubeops-workspace": selected.value.id },
      body: {
        projectName: selected.value.name,
        repoUrl: selected.value.repoUrl,
        branch: selected.value.defaultBranch,
        environment: {},
      },
    });
    deployedId.value = result.deployment.id;
  } catch (error: any) {
    deployError.value = error?.data?.message || error?.message || "Deployment request failed";
  } finally {
    deployPending.value = false;
  }
}
</script>

<template>
  <section class="border-b border-violet-500/10 bg-[#0a0912] px-4 py-3">
    <div class="flex flex-wrap items-center gap-3">
      <div class="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
        Workspace
      </div>
      <USelect
        v-model="selectedId"
        :items="data?.workspaces.map(workspace => ({ label: workspace.name, value: workspace.id })) || []"
        :disabled="pending || !data?.workspaces.length"
        class="min-w-56"
        size="sm"
        :ui="{ base: 'rounded-none font-mono' }"
      />
      <span v-if="selected" class="font-mono text-[10px] text-white/40">
        {{ selected.environment }} · {{ selected.defaultBranch }}
      </span>
      <UButton
        v-if="selected"
        label="Deploy"
        icon="i-lucide-rocket"
        size="sm"
        square
        :loading="deployPending"
        class="rounded-none"
        @click="deploy"
      />
      <span v-else class="font-mono text-[10px] text-white/40">
        UNCONFIGURED
      </span>
    </div>
    <div v-if="selected" class="mt-2 truncate font-mono text-[10px] text-white/40">
      {{ selected.repoUrl }}
    </div>
    <div v-if="deployedId" class="mt-2 font-mono text-[10px] text-emerald-400">
      Deployment queued: {{ deployedId }}
    </div>
    <div v-if="deployError" class="mt-2 font-mono text-[10px] text-red-400">
      {{ deployError }}
    </div>
  </section>
</template>
