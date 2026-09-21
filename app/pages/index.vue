<script setup lang="ts">
import { startChat } from "~/composables/chat/navigation";

const input = ref("");

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
});

function createChat(prompt: string) {
  const text = prompt.trim();
  if (!text) return;
  input.value = "";
  void startChat(text);
}

function onSubmit() { createChat(input.value); }
function summarizeDay() { void startChat("Summarize my day using the daily-summary skill."); }

const quickChats = [
  { label: "Who are you?", icon: "i-lucide-user-round", action: () => createChat("Who are you?") },
  { label: "What can you help me with?", icon: "i-lucide-message-circle-question", action: () => createChat("What can you help me with?") },
  { label: "What is the weather in Paris?", icon: "i-lucide-sun", action: () => createChat("What is the weather in Paris?") },
  { label: "What do you remember about me?", icon: "i-lucide-brain", action: () => createChat("What do you remember about me?") },
  { label: "Summarize my day", icon: "i-lucide-calendar-days", action: summarizeDay },
];
</script>

<template>
  <UDashboardPanel id="home" class="min-h-0" :ui="{ body: 'p-0 sm:p-0' }">
    <template #header><AppNavbar /></template>

    <template #body>
      <div class="hero-glow flex min-h-full">
        <UContainer class="flex flex-1 flex-col justify-center py-10 sm:py-14">
          <div class="max-w-3xl">
            <div class="mb-3 velclaw-label text-violet-300">VELCLAW / IDE</div>
            <div class="flex items-center gap-4">
              <AppLogo class="h-10 w-10 sm:h-12 sm:w-12" />
              <div>
                <h1 class="font-mono text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
                  {{ greeting }}
                </h1>
                <p class="mt-1 text-sm text-muted sm:text-base">
                  Connected development workspace
                </p>
              </div>
            </div>

            <div class="mt-8 max-w-3xl velclaw-panel p-3">
              <UChatPrompt v-model="input" class="[view-transition-name:chat-prompt]" variant="subtle" :ui="{ base: 'px-1.5' }" @submit="onSubmit">
                <template #footer>
                  <UChatPromptSubmit class="ms-auto shrink-0" color="primary" size="sm" />
                </template>
              </UChatPrompt>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <UButton
                v-for="quickChat in quickChats"
                :key="quickChat.label"
                :icon="quickChat.icon"
                :label="quickChat.label"
                size="sm"
                color="neutral"
                variant="outline"
                class="rounded-none font-mono text-xs"
                @click="quickChat.action()"
              />
            </div>
          </div>
        </UContainer>
      </div>
    </template>
  </UDashboardPanel>
</template>
