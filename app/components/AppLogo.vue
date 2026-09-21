<script setup lang="ts">
const config = useRuntimeConfig();
const logoSrc = `${config.app.baseURL}velclaw-mark.svg`;
</script>

<template>
  <img
    :src="logoSrc"
    alt="Velclaw"
    class="inline-block shrink-0 object-contain"
    aria-hidden="true"
  >
</template>
