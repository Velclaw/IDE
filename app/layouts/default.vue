<script setup lang="ts">
import { startNewChat } from "~/composables/chat/navigation";
import { useThreadList } from "~/composables/chat/useThreads";

const sidebarOpen = ref(false);
const searchOpen = ref(false);

const { threads, pending, refresh } = useThreadList();
const workspaceId = useState<string>("velclaw-workspace-id", () => "");

const ecosystemLinks = [
  { label: "Velclaw Core", description: "Core platform", href: "https://github.com/Velclaw/VELCLAW", icon: "i-lucide-box" },
  { label: "KubeOps", description: "Control plane", href: "https://github.com/Velclaw/nextjs-enterprise-boilerplate", icon: "i-lucide-layers-3" },
  { label: "Documentation", description: "docs.velclaw.ai", href: "https://docs.velclaw.ai", icon: "i-lucide-book-open" },
];

const searchGroups = computed(() => [
  {
    id: "actions",
    label: "Actions",
    items: [
      {
        label: "New chat",
        to: "/",
        icon: "i-lucide-circle-plus",
        kbds: ["meta", "o"],
        onSelect: () => startNewChat(),
      },
    ],
  },
  ...(threads.value.length
    ? [{
        id: "threads",
        label: "Recent chats",
        items: threads.value.map(thread => ({
          label: thread.title,
          to: `/chat/${thread.id}`,
          icon: "i-lucide-message-square",
        })),
      }]
    : []),
]);

defineShortcuts({
  meta_o: () => startNewChat(),
  meta_k: () => {
    searchOpen.value = true;
  },
});
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      id="default"
      v-model:open="sidebarOpen"
      :min-size="13"
      collapsible
      resizable
      :menu="{ inset: false }"
      class="border-r border-violet-500/15 bg-[#08070d] py-3 dark:[--ui-bg-elevated:var(--ui-bg-muted)]"
    >
      <template #header="{ collapsed }">
        <NuxtLink
          to="/"
          class="flex items-center min-w-0"
          :class="collapsed ? 'mx-auto' : 'gap-2 px-2'"
        >
          <AppLogo class="h-7 w-7 shrink-0" />
          <span v-if="!collapsed" class="font-mono text-sm font-bold tracking-[0.18em] text-white">
            VELCLAW / IDE
          </span>
        </NuxtLink>

        <UDashboardSidebarCollapse v-if="!collapsed" class="ms-auto" />
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :items="[
            {
              label: 'New chat',
              icon: 'i-lucide-circle-plus',
              kbds: ['meta', 'o'],
              onSelect: () => startNewChat(),
            },
            {
              label: 'Search',
              icon: 'i-lucide-search',
              kbds: ['meta', 'k'],
              onSelect: () => {
                searchOpen = true;
              },
            },
          ]"
          :collapsed="collapsed"
          orientation="vertical"
        >
          <template #item-trailing="{ item }">
            <div
              v-if="item.kbds?.length"
              class="flex items-center gap-px opacity-0 transition-opacity group-hover:opacity-100"
            >
              <UKbd
                v-for="kbd in item.kbds"
                :key="kbd"
                :value="kbd"
                size="sm"
                variant="soft"
                class="rounded-none bg-violet-500/10"
              />
            </div>
          </template>
        </UNavigationMenu>

        <div v-if="!collapsed" class="mt-5 border-t border-violet-500/10 pt-4">
          <div class="px-2 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            Ecosystem
          </div>
          <div class="space-y-1">
            <a
              v-for="link in ecosystemLinks"
              :key="link.label"
              :href="link.href"
              target="_blank"
              rel="noreferrer"
              class="group flex items-center gap-2 border border-transparent px-2 py-2 transition-colors hover:border-violet-500/40 hover:bg-violet-500/5"
            >
              <UIcon :name="link.icon" class="size-4 text-violet-400" />
              <div class="min-w-0">
                <div class="truncate font-mono text-xs text-highlighted">{{ link.label }}</div>
                <div class="truncate text-[10px] text-muted">{{ link.description }}</div>
              </div>
            </a>
          </div>
        </div>

        <ChatThreadList
          v-if="!collapsed"
          class="mt-4 min-h-0 flex-1"
          :threads="threads"
          :pending="pending"
          @refresh="refresh()"
        />
      </template>

      <template #footer />
    </UDashboardSidebar>

    <UDashboardSearch
      v-model:open="searchOpen"
      placeholder="Search chats and actions..."
      :groups="searchGroups"
    />

    <div class="velclaw-shell m-0 flex flex-1 min-w-0 flex-col overflow-hidden bg-muted lg:ml-0">
      <WorkspaceBar />
      <DeploymentPanel v-if="workspaceId" :workspace-id="workspaceId" />
      <div class="min-h-0 flex-1 overflow-hidden">
        <slot />
      </div>
    </div>
  </UDashboardGroup>
</template>
