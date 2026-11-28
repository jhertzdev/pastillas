<template>
  <router-view />
</template>

<script setup lang="ts">
import '@fontsource-variable/source-sans-3';
import { onMounted } from 'vue';
import { usePastillasStore } from '@/stores/pastillas';

onMounted(() => {
  const store = usePastillasStore();
  void store.inicializar();
});
</script>
