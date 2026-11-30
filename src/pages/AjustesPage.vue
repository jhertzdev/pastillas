<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Ajustes</h1>
        </div>
      </header>

      <section class="panel settings-block">
        <h2>Tasa BCV</h2>
        <p class="text-soft settings-help">
          Tipo de cambio (bolívares por dólar) usado para calcular el precio en $
          al registrar una compra. También puedes cambiarla desde el formulario de
          compra.
        </p>
        <div class="row items-center q-gutter-sm">
          <q-input
            v-model.number="tasaLocal"
            type="number"
            label="Bs por dólar"
            filled
            min="0"
            style="max-width: 200px"
          />
          <q-btn
            color="primary"
            unelevated
            no-caps
            label="Guardar"
            :disable="tasaLocal == null || tasaLocal <= 0"
            @click="guardarTasa"
          />
        </div>
      </section>

      <section class="panel settings-block">
        <h2>Respaldo</h2>
        <p class="text-soft settings-help">
          Los datos se guardan localmente en este dispositivo. Exporta el respaldo para
          tener una copia de seguridad.
        </p>
        <div class="row q-gutter-sm">
          <q-btn
            color="primary"
            unelevated
            no-caps
            icon="download"
            label="Exportar respaldo"
            @click="exportar"
          />
          <q-btn
            color="secondary"
            unelevated
            no-caps
            icon="upload"
            label="Importar respaldo"
            @click="abrirArchivo"
          />
        </div>
      </section>

      <section class="panel settings-block">
        <h2>Procesamiento diario</h2>
        <p class="text-soft settings-help">
          Normalmente el día se procesa automáticamente al abrir la app.
          Último día procesado: <b class="num">{{ ultimaFechaTexto }}</b>
        </p>
        <q-btn
          color="primary"
          outline
          no-caps
          icon="sync"
          label="Procesar día ahora"
          @click="procesar"
        />
      </section>

      <input
        ref="inputArchivo"
        type="file"
        accept="application/json"
        class="hidden"
        @change="onArchivo"
      />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { hoyISO, parseISO } from '@/services/fechas';

const $q = useQuasar();
const store = usePastillasStore();

const ultimaFechaTexto = computed(() => {
  const f = store.ultimaFechaProcesada;
  if (!f) return '—';
  return parseISO(f).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
});

const inputArchivo = ref<HTMLInputElement | null>(null);

const tasaLocal = ref<number | null>(store.tasaBcv || null);

function guardarTasa() {
  if (tasaLocal.value != null && tasaLocal.value > 0) {
    void store.actualizarTasaBcv(tasaLocal.value);
    $q.notify({ type: 'positive', message: 'Tasa actualizada', position: 'top' });
  }
}

async function exportar() {
  const json = await store.exportar();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pastillas-respaldo-${hoyISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function abrirArchivo() {
  inputArchivo.value?.click();
}

async function onArchivo(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const texto = await file.text();
  try {
    await store.importar(texto);
    $q.notify({ type: 'positive', message: 'Respaldo importado', position: 'top' });
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo importar el archivo', position: 'top' });
  } finally {
    input.value = '';
  }
}

async function procesar() {
  await store.inicializar();
  $q.notify({ type: 'positive', message: 'Día procesado', position: 'top' });
}
</script>
