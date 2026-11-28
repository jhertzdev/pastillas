<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="app-header bg-white">
      <q-toolbar class="app-toolbar">
        <q-toolbar-title class="brand">
          <span class="brand-mark" aria-hidden="true">
            <q-icon name="medication" />
          </span>
          <span class="brand-name">Pastillas</span>
        </q-toolbar-title>

        <q-btn
          flat
          dense
          no-caps
          color="primary"
          icon="sync"
          label="Procesar día"
          class="process-btn"
          @click="onProcesar"
        />
      </q-toolbar>
    </q-header>

    <q-drawer
      v-if="!$q.screen.lt.md"
      show-if-above
      :width="232"
      class="app-drawer"
    >
      <nav class="drawer-nav" aria-label="Navegación principal">
        <q-item
          v-for="item in menu"
          :key="item.label"
          :to="item.to"
          exact
          clickable
          class="nav-item"
          active-class="nav-item--active"
        >
          <q-item-section avatar class="nav-avatar">
            <q-icon :name="item.icon" size="20px" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="nav-label">{{ item.label }}</q-item-label>
          </q-item-section>
        </q-item>
      </nav>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer v-if="$q.screen.lt.md" class="app-footer bg-white">
      <nav class="bottom-nav" aria-label="Navegación principal">
        <q-btn
          v-for="item in menu"
          :key="item.label"
          :to="item.to"
          exact
          flat
          no-caps
          class="bottom-nav__btn"
          active-class="bottom-nav__btn--active"
        >
          <div class="bottom-nav__inner">
            <q-icon :name="item.icon" size="22px" />
            <span class="bottom-nav__label">{{ item.label }}</span>
          </div>
        </q-btn>
      </nav>
    </q-footer>
  </q-layout>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';

const $q = useQuasar();
const store = usePastillasStore();

const menu = [
  { label: 'Hoy', icon: 'today', to: '/' },
  { label: 'Inventario', icon: 'inventory_2', to: '/inventario' },
  { label: 'Recetas', icon: 'medication', to: '/recetas' },
  { label: 'Pacientes', icon: 'people', to: '/pacientes' },
  { label: 'Ajustes', icon: 'settings', to: '/ajustes' },
];

async function onProcesar() {
  await store.inicializar();
  $q.notify({ type: 'positive', message: 'Día procesado', position: 'top' });
}
</script>

<style scoped>
.app-header {
  border-bottom: 1px solid var(--line);
  box-shadow: none;
}
.app-toolbar {
  min-height: 60px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 650;
  letter-spacing: -0.01em;
}
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--primary-soft);
  color: var(--primary);
}
.brand-name {
  color: var(--ink);
  font-size: 1.0625rem;
}
.process-btn {
  font-weight: 600;
}

.app-drawer {
  border-right: 1px solid var(--line);
  background: var(--surface);
}
.drawer-nav {
  padding: 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-item {
  border-radius: 9px;
  color: var(--ink-soft);
  min-height: 42px;
}
.nav-item :deep(.q-focus-helper) {
  border-radius: 9px;
}
.nav-item--active {
  background: var(--primary-soft);
  color: var(--primary-soft-ink);
  font-weight: 650;
}
.nav-item--active .nav-label {
  font-weight: 650;
}
.nav-avatar {
  min-width: 0;
  padding-right: 10px;
}
.nav-label {
  font-size: 0.9375rem;
}

.app-footer {
  border-top: 1px solid var(--line);
  box-shadow: none;
  padding-bottom: env(safe-area-inset-bottom);
}
.bottom-nav {
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  padding: 6px 8px;
}
.bottom-nav__btn {
  flex: 1 1 0;
  min-height: 52px;
  border-radius: 10px;
  color: var(--ink-faint);
}
.bottom-nav__btn--active {
  color: var(--primary);
  background: var(--primary-soft);
}
.bottom-nav__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.bottom-nav__label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}
</style>
