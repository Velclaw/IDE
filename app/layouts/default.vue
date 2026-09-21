<script setup lang="ts">
import { startNewChat } from "~/composables/chat/navigation";
import { useThreadList } from "~/composables/chat/useThreads";
const sidebarOpen = ref(false), searchOpen = ref(false);
const { threads, pending, refresh } = useThreadList();
const workspaceId = useState<string>("velclaw-workspace-id", () => "");
const navItems = [
  { label: "Home", icon: "i-lucide-house", to: "/" },
  { label: "Chat", icon: "i-lucide-message-square", to: "/" },
  { label: "Workspaces", icon: "i-lucide-folder-git-2", to: "/workspaces" },
  { label: "Deployments", icon: "i-lucide-rocket", to: "/deployments" },
  { label: "KubeOps", icon: "i-lucide-layers-3", to: "/kubeops" },
  { label: "Integrations", icon: "i-lucide-plug", to: "/integrations" },
  { label: "Slack", icon: "i-lucide-message-circle", to: "/integrations/slack" },
  { label: "Templates", icon: "i-lucide-layout-template", to: "/templates" },
];
const utilityItems = [
  { label: "Settings", icon: "i-lucide-settings-2", to: "/settings" },
  { label: "Help", icon: "i-lucide-circle-help", to: "/help" },
];
const searchGroups = computed(() => [{
  id: "navigation", label: "Navigation",
  items: [...navItems, ...utilityItems],
}, ...(threads.value.length ? [{
  id: "threads", label: "Recent chats",
  items: threads.value.map(thread => ({ label: thread.title, to: `/chat/${thread.id}`, icon: "i-lucide-message-square" })),
}] : [])]);
defineShortcuts({ meta_o: () => startNewChat(), meta_k: () => { searchOpen.value = true; } });
</script>
<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar id="default" v-model:open="sidebarOpen" :min-size="15" collapsible resizable :menu="{ inset: false }" class="border-r border-violet-500/15 bg-[#08070d]">
      <template #header="{ collapsed }">
        <NuxtLink to="/" class="flex min-w-0 items-center" :class="collapsed ? 'mx-auto' : 'gap-3 px-2'">
          <AppLogo class="h-8 w-8 shrink-0" />
          <div v-if="!collapsed" class="min-w-0">
            <div class="font-mono text-sm font-bold tracking-[0.18em] text-white">VELCLAW / IDE</div>
            <div class="font-mono text-[9px] uppercase tracking-[0.2em] text-violet-300/60">Engineering workspace</div>
          </div>
        </NuxtLink>
        <UDashboardSidebarCollapse v-if="!collapsed" class="ms-auto" />
      </template>
      <template #default="{ collapsed }">
        <div class="mt-3">
          <UButton v-if="!collapsed" block icon="i-lucide-circle-plus" label="New chat" color="primary" class="rounded-none justify-start font-mono text-xs" @click="startNewChat()" />
          <UButton v-else square icon="i-lucide-circle-plus" color="primary" class="rounded-none mx-auto" aria-label="New chat" @click="startNewChat()" />
        </div>
        <UNavigationMenu :items="navItems" :collapsed="collapsed" orientation="vertical" class="mt-4" :ui="{ link: 'rounded-none font-mono text-xs', linkLeadingIcon: 'text-violet-300' }" />
        <div class="my-4 border-t border-violet-500/10" />
        <UNavigationMenu :items="utilityItems" :collapsed="collapsed" orientation="vertical" :ui="{ link: 'rounded-none font-mono text-xs', linkLeadingIcon: 'text-violet-300' }" />
        <div v-if="!collapsed" class="mt-4 border-t border-violet-500/10 pt-4 px-2">
          <div class="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">System</div>
          <div class="mt-2 flex items-center gap-2 font-mono text-[10px] text-emerald-400"><span class="size-1.5 bg-emerald-400" /> SELF-HOSTED</div>
          <div class="mt-1 font-mono text-[9px] text-white/25">VELCLAW CONTROL PLANE</div>
        </div>
        <ChatThreadList v-if="!collapsed" class="mt-4 min-h-0 flex-1" :threads="threads" :pending="pending" @refresh="refresh()" />
      </template>
    </UDashboardSidebar>
    <UDashboardSearch v-model:open="searchOpen" placeholder="Search Velclaw..." :groups="searchGroups" />
    <div class="velclaw-shell m-0 flex min-w-0 flex-1 flex-col overflow-hidden bg-[#09080f]">
      <AppNavbar />
      <WorkspaceBar />
      <DeploymentPanel v-if="workspaceId" :workspace-id="workspaceId" />
      <main class="min-h-0 flex-1 overflow-auto"><slot /></main>
    </div>
  </UDashboardGroup>
</template>