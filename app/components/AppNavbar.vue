<script setup lang="ts">
import { startNewChat } from "~/composables/chat/navigation";
</script>

<template>
  <UDashboardNavbar
    class="pointer-events-none absolute inset-x-0 top-0 z-10 border-b border-violet-500/10 bg-[#08070d]/70 backdrop-blur sm:px-4"
    :ui="{ left: 'pointer-events-auto min-w-0', right: 'pointer-events-auto gap-1' }"
  >
    <template #left>
      <div class="flex items-center gap-2"><UIcon name="i-lucide-terminal-square" class="size-4 text-violet-300" /><span class="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-white/40 sm:inline">VELCLAW / IDE</span><slot name="title" /></div>
    </template>

    <template #right>
      <slot />

      <UserMenu />

      <UColorModeButton class="rounded-none" />

      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-circle-plus"
        class="rounded-none lg:hidden"
        aria-label="New chat"
        @click="startNewChat()"
      />
    </template>
  </UDashboardNavbar>
</template>
