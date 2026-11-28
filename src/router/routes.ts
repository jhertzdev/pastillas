import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      { path: '', name: 'hoy', component: () => import('@/pages/HoyPage.vue') },
      {
        path: 'inventario',
        name: 'inventario',
        component: () => import('@/pages/InventarioPage.vue'),
      },
      {
        path: 'recetas',
        name: 'recetas',
        component: () => import('@/pages/RecetasPage.vue'),
      },
      {
        path: 'pacientes',
        name: 'pacientes',
        component: () => import('@/pages/PacientesPage.vue'),
      },
      {
        path: 'ajustes',
        name: 'ajustes',
        component: () => import('@/pages/AjustesPage.vue'),
      },
    ],
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue'),
  },
];

export default routes;
