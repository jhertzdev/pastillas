<template>
  <div :class="simple ? 'renglon-simple' : 'renglon'">
    <div v-if="!simple" class="renglon__head">
      <span class="renglon__title">Medicamento {{ index + 1 }}</span>
      <q-btn
        v-if="removible"
        flat
        dense
        round
        icon="close"
        color="grey-7"
        aria-label="Quitar medicamento"
        @click="$emit('remove')"
      />
    </div>

    <q-select
      v-model="renglon.medicamentoId"
      :options="medicamentoOpciones"
      label="Medicamento"
      filled
      emit-value
      map-options
      class="q-mb-sm"
    />

    <div class="row q-col-gutter-sm q-mb-sm">
      <div class="col-6">
        <q-input v-model.number="renglon.cajas" type="number" label="Cajas" filled min="1" />
      </div>
      <div class="col-6">
        <q-input
          v-model.number="renglon.tabletasPorCaja"
          type="number"
          label="Tabletas por caja"
          filled
          min="1"
        />
      </div>
    </div>

    <div class="row q-col-gutter-sm q-mb-sm">
      <div class="col-6">
        <q-input
          v-model.number="renglon.precioUnitario"
          type="number"
          label="Precio unitario ($)"
          filled
          min="0"
        />
      </div>
      <div class="col-6">
        <q-input v-model.number="renglon.precioBs" type="number" label="Precio (Bs)" filled min="0" />
      </div>
    </div>

    <q-input v-model="renglon.laboratorio" label="Laboratorio" filled class="q-mb-sm" />

    <div v-if="!simple" class="renglon__total text-caption text-grey-7">
      {{ totalTabletas }} {{ totalTabletas === 1 ? 'tableta' : 'tabletas' }} · ${{ subtotal.toFixed(2) }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

export interface RenglonDraft {
  id: string;
  /** id de la fila Compra en la BD (solo al editar un ticket existente) */
  compraId?: number;
  medicamentoId: number | null;
  cajas: number | null;
  tabletasPorCaja: number | null;
  laboratorio: string;
  precioUnitario: number | null;
  precioBs: number | null;
}

const renglon = defineModel<RenglonDraft>({ required: true });

const props = defineProps<{
  tasa: number;
  medicamentoOpciones: { label: string; value: number }[];
  index: number;
  removible: boolean;
  /** Modo edición de una sola línea: sin encabezado ni caja contenedora */
  simple?: boolean;
}>();

defineEmits<{ (e: 'remove'): void }>();

function aNumero(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

const ultimo = ref<'$' | 'bs'>('$');
let sincronizando = false;

// $ -> Bs
watch(
  () => renglon.value.precioUnitario,
  (raw) => {
    if (sincronizando) return;
    const v = aNumero(raw);
    sincronizando = true;
    if (v != null) {
      ultimo.value = '$';
      renglon.value.precioBs = redondear(v * props.tasa);
    } else {
      renglon.value.precioBs = null;
    }
    sincronizando = false;
  },
);

// Bs -> $
watch(
  () => renglon.value.precioBs,
  (raw) => {
    if (sincronizando) return;
    const v = aNumero(raw);
    sincronizando = true;
    if (v != null && props.tasa > 0) {
      ultimo.value = 'bs';
      renglon.value.precioUnitario = redondear(v / props.tasa);
    } else if (v == null) {
      renglon.value.precioUnitario = null;
    }
    sincronizando = false;
  },
);

// Tasa compartida: recalcula según el último campo editado
watch(
  () => props.tasa,
  (tasa) => {
    if (sincronizando || tasa <= 0) return;
    sincronizando = true;
    if (ultimo.value === 'bs' && renglon.value.precioBs != null) {
      renglon.value.precioUnitario = redondear(
        aNumero(renglon.value.precioBs)! / tasa,
      );
    } else if (renglon.value.precioUnitario != null) {
      renglon.value.precioBs = redondear(
        aNumero(renglon.value.precioUnitario)! * tasa,
      );
    }
    sincronizando = false;
  },
);

const totalTabletas = computed(
  () => (Number(renglon.value.cajas) || 0) * (Number(renglon.value.tabletasPorCaja) || 0),
);
const subtotal = computed(
  () => (Number(renglon.value.precioUnitario) || 0) * (Number(renglon.value.cajas) || 0),
);
</script>

<style scoped>
.renglon {
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 12px;
}
.renglon-simple {
  margin-bottom: 0;
}
.renglon__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.renglon__title {
  font-weight: 650;
  font-size: 0.9375rem;
  color: var(--ink);
}
.renglon__total {
  font-variant-numeric: tabular-nums;
}
</style>
