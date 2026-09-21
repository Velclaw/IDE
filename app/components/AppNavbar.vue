<script setup lang="ts">
import { startNewChat } from "~/composables/chat/navigation";
</script>
<template>
  <UDashboardNavbar class="border-b border-violet-500/10 bg-[#08070d]/95 backdrop-blur" :ui="{ left: 'min-w-0', right: 'gap-2' }">
    <template #left><div class="hidden md:flex items-center gap-2"><UIcon name="i-lucide-terminal-square" class="size-4 text-violet-300" /><span class="font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">Velclaw development workspace</span></div></template>
    <template #right>
      <UButton color="neutral" variant="outline" icon="i-lucide-search" label="Search" size="xs" class="hidden sm:inline-flex rounded-none font-mono text-[10px]" />
      <UButton color="neutral" variant="ghost" icon="i-lucide-circle-plus" class="lg:hidden rounded-none" aria-label="New chat" @click="startNewChat()" />
      <UColorModeButton class="rounded-none" />
      <UserMenu />
    </template>
  </UDashboardNavbar>
</template>