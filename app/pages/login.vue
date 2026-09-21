<script setup lang="ts">
import { authClient } from "~/lib/auth-client";

definePageMeta({
  layout: false,
  prerender: true,
});

const route = useRoute();
const mode = ref<"sign-in" | "sign-up">("sign-in");
const email = ref("");
const password = ref("");
const name = ref("");
const error = ref("");
const loading = ref(false);

const highlights = [
  { icon: "i-lucide-terminal-square", label: "Development workspace" },
  { icon: "i-lucide-git-branch", label: "Repositories & deployments" },
  { icon: "i-lucide-server-cog", label: "Self-hosted infrastructure" },
  { icon: "i-lucide-brain", label: "AI-assisted engineering" },
];

const redirectTo = computed(() => {
  const value = route.query.redirect;
  return typeof value === "string" && value.startsWith("/") ? value : "/";
});

async function handleSubmit() {
  error.value = "";
  loading.value = true;

  try {
    const result = mode.value === "sign-up"
      ? await authClient.signUp.email({
          email: email.value,
          password: password.value,
          name: name.value || email.value.split("@")[0] || "User",
        })
      : await authClient.signIn.email({
          email: email.value,
          password: password.value,
        });

    if (result.error) {
      error.value = result.error.message ?? (mode.value === "sign-in" ? "Sign in failed." : "Sign up failed.");
      return;
    }

    await navigateTo(redirectTo.value);
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="min-h-svh bg-[#07050d] text-white">
    <div class="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_460px]">
      <section class="relative hidden overflow-hidden border-r border-violet-500/20 lg:flex lg:flex-col lg:justify-between p-12">
        <div class="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_20%_15%,rgba(139,92,246,0.18),transparent_35%),radial-gradient(circle_at_75%_75%,rgba(124,44,255,0.10),transparent_30%)]" />
        <div class="relative">
          <NuxtLink to="/" class="inline-flex items-center gap-3" aria-label="Velclaw IDE">
            <AppLogo class="h-10 w-10" />
            <span class="font-mono text-sm font-bold tracking-[0.24em]">VELCLAW / IDE</span>
          </NuxtLink>
        </div>

        <div class="relative max-w-2xl">
          <p class="mb-4 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-300">
            Connected engineering workspace
          </p>
          <h1 class="max-w-xl font-mono text-4xl font-semibold tracking-tight text-white xl:text-5xl">
            Build, operate, and ship from the Velclaw workspace.
          </h1>
          <p class="mt-6 max-w-xl text-sm leading-7 text-white/55">
            One workspace for repositories, AI-assisted development, deployments, and self-hosted infrastructure.
          </p>
          <div class="mt-8 grid max-w-xl gap-2 sm:grid-cols-2">
            <div
              v-for="item in highlights"
              :key="item.label"
              class="flex items-center gap-3 border border-violet-500/15 bg-white/[0.02] px-3 py-3"
            >
              <UIcon :name="item.icon" class="size-4 text-violet-300" />
              <span class="font-mono text-xs text-white/70">{{ item.label }}</span>
            </div>
          </div>
        </div>

        <div class="relative font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
          VELCLAW SYSTEM / IDE
        </div>
      </section>

      <section class="flex items-center justify-center border-l border-violet-500/10 px-6 py-10">
        <div class="w-full max-w-sm">
          <div class="mb-8 lg:hidden">
            <NuxtLink to="/" class="inline-flex items-center gap-3" aria-label="Velclaw IDE">
              <AppLogo class="h-9 w-9" />
              <span class="font-mono text-sm font-bold tracking-[0.2em]">VELCLAW / IDE</span>
            </NuxtLink>
          </div>

          <div class="mb-8">
            <p class="font-mono text-[10px] uppercase tracking-[0.22em] text-violet-300">Access</p>
            <h2 class="mt-2 font-mono text-2xl font-semibold text-white">
              {{ mode === "sign-in" ? "Sign in to Velclaw" : "Create your Velclaw account" }}
            </h2>
            <p class="mt-2 text-sm text-white/45">
              Continue to your engineering workspace.
            </p>
          </div>

          <form class="space-y-4" @submit.prevent="handleSubmit">
            <UFormField v-if="mode === 'sign-up'" label="Name">
              <UInput v-model="name" class="w-full" autocomplete="name" placeholder="Your name" />
            </UFormField>
            <UFormField label="Email">
              <UInput v-model="email" class="w-full" type="email" autocomplete="email" required placeholder="you@example.com" />
            </UFormField>
            <UFormField label="Password">
              <UInput v-model="password" class="w-full" type="password" autocomplete="current-password" required minlength="8" placeholder="••••••••" />
            </UFormField>

            <p v-if="error" class="border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">
              {{ error }}
            </p>

            <UButton type="submit" block color="primary" :loading="loading">
              {{ mode === "sign-in" ? "Sign in" : "Create account" }}
            </UButton>
          </form>

          <button
            type="button"
            class="mt-6 w-full border border-violet-500/20 px-3 py-2.5 font-mono text-xs text-white/55 transition-colors hover:border-violet-400/50 hover:text-white"
            @click="mode = mode === 'sign-in' ? 'sign-up' : 'sign-in'"
          >
            {{ mode === "sign-in" ? "Need an account? Create one" : "Already have an account? Sign in" }}
          </button>

          <p class="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-white/25">
            Velclaw self-hosted system
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
