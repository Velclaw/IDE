<script setup lang="ts">
const colorMode = useColorMode();

const themeColor = computed(() => (colorMode.value === "dark" ? "#08070b" : "#ffffff"));

useHead({
  meta: [
    { key: "theme-color", name: "theme-color", content: themeColor },
  ],
});

useSiteSeo();
</script>

<template>
  <UApp :toaster="{ position: 'top-right' }" :tooltip="{ delayDuration: 200 }">
    <NuxtLoadingIndicator color="var(--velclaw-violet)" />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
