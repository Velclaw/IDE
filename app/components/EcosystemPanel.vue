<script setup lang="ts">
import type { EcosystemHealthState } from "~/composables/useEcosystem";

const { data, pending, refresh } = useEcosystem();

const stateLabel: Record<EcosystemHealthState, string> = {
  online: "ONLINE",
  degraded: "DEGRADED",
  offline: "OFFLINE",
  unconfigured: "UNCONFIGURED",
};

const stateColor: Record<EcosystemHealthState, "success" | "warning" | "error" | "neutral"> = {
  online: "success",
  degraded: "warning",
  offline: "error",
  unconfigured: "neutral",
};
</script>

<template>
  <section class="border border-default bg-elevated/20">
    <header class="flex items-center justify-between border-b border-default px-4 py-3">
      <div>
        <div class="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
          Velclaw Ecosystem
        </div>
        <div class="mt-1 text-xs text-highlighted">
          Runtime connections
        </div>
      </div>
      <UButton
        icon="i-lucide-refresh-cw"
        variant="ghost"
        size="xs"
        square
        :loading="pending"
        aria-label="Refresh ecosystem status"
        @click="refresh()"
      />
    </header>

    <div class="divide-y divide-default">
      <a
        v-for="service in data?.services"
        :key="service.id"
        :href="service.url"
        target="_blank"
        rel="noreferrer"
        class="group flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-violet-500/5"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <UIcon
              :name="service.kind === 'control-plane' ? 'i-lucide-layers-3' : service.kind === 'docs' ? 'i-lucide-book-open' : 'i-lucide-box'"
              class="size-4 text-violet-400"
            />
            <span class="truncate font-mono text-xs font-semibold text-highlighted">
              {{ service.name }}
            </span>
          </div>
          <div class="mt-1 truncate text-[10px] text-muted">
            {{ service.repo }}
          </div>
        </div>

        <UBadge
          size="xs"
          variant="subtle"
          :color="stateColor[service.health?.state || 'unconfigured']"
          class="shrink-0 rounded-none font-mono text-[9px] tracking-[0.12em]"
        >
          {{ stateLabel[service.health?.state || "unconfigured"] }}
        </UBadge>
      </a>

      <div v-if="!data?.services?.length" class="px-4 py-6 text-xs text-muted">
        Ecosystem configuration is not available.
      </div>
    </div>
  </section>
</template>
