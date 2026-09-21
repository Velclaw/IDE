<script setup lang="ts">
import { startChat } from "~/composables/chat/navigation";
const input = ref("");
const greeting = computed(() => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; });
function createChat(prompt: string) { const text = prompt.trim(); if (!text) return; input.value = ""; void startChat(text); }
const quickActions = [
  { label: "New workspace", icon: "i-lucide-folder-plus", to: "/workspaces" },
  { label: "Deploy application", icon: "i-lucide-rocket", to: "/deployments" },
  { label: "Open KubeOps", icon: "i-lucide-layers-3", to: "/kubeops" },
  { label: "Connect integration", icon: "i-lucide-plug", to: "/integrations" },
];
</script>
<template>
  <div class="hero-glow min-h-full"><UContainer class="py-8 sm:py-12">
    <section class="relative overflow-hidden border border-violet-500/20 bg-[#0a0912] p-6 sm:p-8">
      <div class="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,.16),transparent_32%)]" />
      <div class="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div class="max-w-2xl"><div class="velclaw-label text-violet-300">VELCLAW / IDE</div>
          <div class="mt-4 flex items-center gap-4"><AppLogo class="h-12 w-12 sm:h-14 sm:w-14" /><div><h1 class="font-mono text-3xl font-semibold tracking-tight text-white sm:text-4xl">{{ greeting }}</h1><p class="mt-1 text-sm text-white/45">Your unified development workspace.</p></div></div>
          <p class="mt-5 max-w-xl text-sm leading-6 text-white/50">Build, deploy, operate, and manage self-hosted infrastructure through the Velclaw control plane.</p>
          <div class="mt-5 inline-flex items-center gap-2 border border-emerald-400/30 bg-emerald-400/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-emerald-400"><span class="size-1.5 bg-emerald-400" /> Self-hosted / Production</div>
        </div>
        <AppLogo class="hidden h-32 w-32 opacity-90 drop-shadow-[0_0_30px_rgba(139,92,246,.35)] lg:block" />
      </div>
    </section>
    <section class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="card in [{ label: 'Active workspaces', value: '—', note: 'Connected projects', icon: 'i-lucide-folder-git-2' }, { label: 'Deployments', value: '—', note: 'KubeOps queue', icon: 'i-lucide-rocket' }, { label: 'System health', value: 'LIVE', note: 'Control plane status', icon: 'i-lucide-heart-pulse' }, { label: 'Runtime', value: 'SELF-HOSTED', note: 'Velclaw infrastructure', icon: 'i-lucide-server-cog' }]" :key="card.label" class="velclaw-panel p-4">
        <div class="flex items-center justify-between"><UIcon :name="card.icon" class="size-5 text-violet-300" /><span class="font-mono text-[9px] uppercase tracking-widest text-white/25">SYSTEM</span></div>
        <div class="mt-5 font-mono text-xl font-semibold text-white">{{ card.value }}</div><div class="mt-1 text-xs text-white/55">{{ card.label }}</div><div class="mt-2 font-mono text-[9px] text-emerald-400/80">{{ card.note }}</div>
      </div>
    </section>
    <section class="mt-4 grid gap-4 xl:grid-cols-[1.4fr_.8fr]">
      <div class="velclaw-panel p-4"><div class="flex items-center justify-between border-b border-violet-500/10 pb-3"><div><div class="font-mono text-xs font-semibold text-white">Recent activity</div><div class="font-mono text-[9px] uppercase tracking-widest text-white/30">Control plane events</div></div><UIcon name="i-lucide-activity" class="size-4 text-violet-300" /></div>
        <div class="divide-y divide-violet-500/10"><div v-for="item in [['KubeOps','Deployment queue ready','now'],['Workspace','Velclaw IDE connected','now'],['Runtime','Self-hosted routing configured','pending'],['Auth','Identity session active','active']]" :key="item[0]" class="flex items-center justify-between gap-4 py-3"><div class="flex items-center gap-3"><span class="size-1.5 bg-violet-400" /><div><div class="font-mono text-xs text-white/75">{{ item[0] }}</div><div class="text-[10px] text-white/35">{{ item[1] }}</div></div></div><span class="font-mono text-[9px] uppercase text-white/25">{{ item[2] }}</span></div></div>
      </div>
      <div class="velclaw-panel p-4"><div class="font-mono text-xs font-semibold text-white">Quick actions</div><div class="mt-3 space-y-2"><NuxtLink v-for="action in quickActions" :key="action.label" :to="action.to" class="flex items-center justify-between border border-violet-500/15 bg-white/[.015] px-3 py-3 transition hover:border-violet-400/50 hover:bg-violet-500/5"><span class="flex items-center gap-3"><UIcon :name="action.icon" class="size-4 text-violet-300" /><span class="font-mono text-xs text-white/75">{{ action.label }}</span></span><UIcon name="i-lucide-chevron-right" class="size-4 text-white/25" /></NuxtLink></div></div>
    </section>
    <section class="mt-4 velclaw-panel p-4"><div class="font-mono text-xs font-semibold text-white">Ask Velclaw</div><div class="mt-3"><UChatPrompt v-model="input" variant="subtle" :ui="{ base: 'px-1.5 rounded-none' }" @submit="createChat(input)"><template #footer><UChatPromptSubmit class="ms-auto shrink-0" color="primary" size="sm" /></template></UChatPrompt></div></section>
  </UContainer></div>
</template>