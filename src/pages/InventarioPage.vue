<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Inventario</h1>
        </div>
        <q-btn
          color="primary"
          unelevated
          no-caps
          icon="add"
          label="Agregar medicamento"
          @click="abrirMedicamento(null)"
        />
      </header>

      <div v-if="store.medicamentos.length" class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Medicamento</th>
              <th>Stock teórico</th>
              <th class="num-c">Real</th>
              <th>Compras</th>
              <th class="num-c">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in store.medicamentos" :key="m.id">
              <td>
                <span class="med-name">{{ nombreMedicamento(m) }}</span>
              </td>
              <td>
                <div class="stockcell">
                  <span class="stocknum num">{{ stockDe(m.id) }}</span>
                  <span class="status" :class="'status--' + estadoStock(m.id)">
                    {{ estadoLabel(m.id) }}
                  </span>
                </div>
              </td>
              <td class="num-c num">{{ realDe(m.id) }}</td>
              <td>
                <q-btn
                  flat
                  dense
                  no-caps
                  color="primary"
                  :label="comprasLabel(m.id)"
                  @click="abrirCompras(m)"
                />
              </td>
              <td class="num-c">
                <div class="row-actions">
                  <q-btn flat dense round icon="add_shopping_cart" color="primary" aria-label="Registrar compra" @click="abrirCompra(m)">
                    <q-tooltip>Registrar compra</q-tooltip>
                  </q-btn>
                  <q-btn flat dense round icon="fact_check" color="primary" aria-label="Conteo real" @click="abrirConteo(m)">
                    <q-tooltip>Conteo real</q-tooltip>
                  </q-btn>
                  <q-btn flat dense round icon="edit" color="grey-8" aria-label="Editar" @click="abrirMedicamento(m)">
                    <q-tooltip>Editar</q-tooltip>
                  </q-btn>
                  <q-btn flat dense round icon="delete" color="negative" aria-label="Eliminar" @click="eliminarMedicamento(m)">
                    <q-tooltip>Eliminar</q-tooltip>
                  </q-btn>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty">
        <q-icon name="inventory_2" size="22px" />
        <p>No hay medicamentos. Agregá el primero.</p>
      </div>
    </div>

    <!-- Diálogo: medicamento -->
    <q-dialog v-model="medicamentoAbierto">
      <q-card style="min-width: 340px">
        <q-card-section>
          <div class="text-h6">
            {{ medicamentoEditando ? 'Editar medicamento' : 'Nuevo medicamento' }}
          </div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-input v-model="medNombre" label="Nombre" filled class="q-mb-sm" />
          <div class="row q-col-gutter-sm">
            <div class="col-7">
              <q-input
                v-model.number="medMg"
                type="number"
                label="Miligramos"
                filled
                min="0"
              />
            </div>
            <div class="col-5">
              <q-input v-model="medUnidad" label="Unidad" filled />
            </div>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn
            flat
            label="Guardar"
            color="primary"
            :disable="!medNombre.trim()"
            @click="guardarMedicamento"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Diálogo: compra -->
    <q-dialog v-model="compraAbierta">
      <q-card style="min-width: 340px">
        <q-card-section>
          <div class="text-h6">Registrar compra</div>
          <div class="text-subtitle2" v-if="compraMedicamento">
            {{ nombreMedicamento(compraMedicamento) }}
          </div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-select
            v-if="!compraMedicamento"
            v-model="compraMedicamentoId"
            :options="medicamentoOpciones"
            label="Medicamento"
            filled
            emit-value
            map-options
            class="q-mb-sm"
          />
          <div class="row q-col-gutter-sm q-mb-xs">
            <div class="col-6">
              <q-input
                v-model.number="compraCajas"
                type="number"
                label="Cajas"
                filled
                min="1"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model.number="compraCantidad"
                type="number"
                label="Tabletas por caja"
                filled
                min="1"
              />
            </div>
          </div>
          <div class="text-caption text-grey-7 q-mb-sm">
            Total: <b>{{ totalTabletasForm }}</b> tableta(s)
            · <b>${{ precioTotalForm.toFixed(2) }}</b>
          </div>
          <q-input
            v-model="compraLaboratorio"
            label="Laboratorio"
            filled
            class="q-mb-sm"
          />
          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-6">
              <q-input
                v-model.number="compraPrecio"
                type="number"
                label="Precio unitario ($)"
                filled
                min="0"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model.number="compraPrecioBs"
                type="number"
                label="Precio (Bs)"
                filled
                min="0"
              />
            </div>
          </div>
          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-6">
              <q-input
                v-model.number="compraTasa"
                type="number"
                label="Tasa BCV (Bs/$)"
                filled
                min="0"
                hint="1 $ = ? Bs"
              />
            </div>
            <div class="col-6">
              <q-input v-model="compraFarmacia" label="Farmacia" filled />
            </div>
          </div>
          <q-input
            v-model="compraFecha"
            label="Fecha de compra"
            filled
            type="date"
          />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn
            flat
            label="Guardar"
            color="primary"
            :disable="!compraMedicamentoId || !compraCantidad || !compraCajas"
            @click="guardarCompra"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Diálogo: detalle de compra -->
    <q-dialog v-model="detalleAbierto">
      <q-card v-if="compraDetalle" style="min-width: 340px">
        <q-card-section>
          <div class="text-h6">
            {{ nombreMedicamentoPorId(compraDetalle.medicamentoId) }}
          </div>
          <div class="text-caption text-grey-7">Detalle de compra</div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <q-list dense>
            <q-item>
              <q-item-section>Cajas</q-item-section>
              <q-item-section side>{{ compraDetalle.cantidadCajas || 1 }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Tabletas por caja</q-item-section>
              <q-item-section side>{{ compraDetalle.cantidadTabletas }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Total de tabletas</q-item-section>
              <q-item-section side>{{ totalTabletasDe(compraDetalle) }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Precio unitario (por caja)</q-item-section>
              <q-item-section side>${{ compraDetalle.precioUnitario.toFixed(2) }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Precio total</q-item-section>
              <q-item-section side>${{ compraDetalle.precioTotal.toFixed(2) }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Laboratorio</q-item-section>
              <q-item-section side>{{ compraDetalle.laboratorio || '—' }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Farmacia</q-item-section>
              <q-item-section side>{{ compraDetalle.farmacia || '—' }}</q-item-section>
            </q-item>
            <q-item>
              <q-item-section>Fecha</q-item-section>
              <q-item-section side>{{ compraDetalle.fechaCompra }}</q-item-section>
            </q-item>
          </q-list>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Cerrar" color="primary" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Diálogo: compras del medicamento -->
    <q-dialog v-model="comprasAbierto">
      <q-card v-if="medicamentoCompras" style="min-width: 400px; max-width: 94vw">
        <q-card-section>
          <div class="text-soft text-caption">Compras</div>
          <div class="stocknum" style="font-size: 1.125rem">
            {{ nombreMedicamento(medicamentoCompras) }}
          </div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-list v-if="comprasDe(medicamentoCompras.id).length" dense separator>
            <q-item
              v-for="c in comprasDe(medicamentoCompras.id)"
              :key="c.id"
              clickable
              @click="comprasAbierto = false; abrirDetalle(c)"
            >
              <q-item-section>
                <q-item-label>
                  <b class="num">{{ totalTabletasDe(c) }}</b> tabletas
                  · ${{ c.precioUnitario.toFixed(2) }}/caja
                </q-item-label>
                <q-item-label caption>
                  {{ c.cantidadCajas || 1 }} × {{ c.cantidadTabletas }}
                  · {{ c.farmacia || '—' }} · {{ c.fechaCompra }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <span class="num" style="font-weight: 650">${{ c.precioTotal.toFixed(2) }}</span>
                <q-btn
                  dense
                  flat
                  round
                  icon="delete"
                  color="negative"
                  aria-label="Eliminar compra"
                  @click.stop="eliminarCompra(c.id)"
                />
              </q-item-section>
            </q-item>
          </q-list>
          <p v-else class="text-soft" style="margin: 0">Sin compras registradas.</p>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn
            flat
            no-caps
            label="Registrar compra"
            color="primary"
            @click="comprasAbierto = false; abrirCompra(medicamentoCompras)"
          />
          <q-btn flat no-caps label="Cerrar" color="grey" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Diálogo: conteo -->
    <q-dialog v-model="conteoAbierto">
      <q-card style="min-width: 320px">
        <q-card-section>
          <div class="text-h6">Conteo real</div>
          <div class="text-subtitle2" v-if="conteoMedicamento">
            {{ nombreMedicamento(conteoMedicamento) }}
          </div>
          <div class="text-caption text-grey-7 q-mb-md" v-if="conteoMedicamento">
            Debería haber <b>{{ stockDe(conteoMedicamento.id) }}</b>.
          </div>
          <q-input
            v-model.number="conteoValor"
            type="number"
            label="Tabletas reales"
            filled
            min="0"
          />
          <q-input v-model="conteoNota" label="Nota (opcional)" filled class="q-mt-sm" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn
            flat
            label="Guardar"
            color="primary"
            :disable="conteoValor == null"
            @click="guardarConteo"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { hoyISO } from '@/services/fechas';
import type { Medicamento, Compra } from '@/types';

const $q = useQuasar();
const store = usePastillasStore();

function nombreMedicamento(m: Medicamento | null): string {
  return m ? store.nombreMedicamento(m) : '—';
}
function nombreMedicamentoPorId(id: number): string {
  const m = store.medicamentoPorId(id);
  return m ? store.nombreMedicamento(m) : '—';
}
function stockDe(id: number): number {
  return store.stock.get(id)?.teorico ?? 0;
}
function realDe(id: number): number {
  return store.stock.get(id)?.real ?? stockDe(id);
}
function comprasDe(id: number): Compra[] {
  return store.compras.filter((c) => c.medicamentoId === id);
}

function totalTabletasDe(c: Compra): number {
  return c.cantidadTabletas * (c.cantidadCajas || 1);
}

// Estado de stock vs. umbral de sus recetas activas
function umbralDe(id: number): number {
  const rs = store.recetasActivas.filter((r) => r.medicamentoId === id);
  if (!rs.length) return 0;
  return Math.min(...rs.map((r) => r.umbralStockBajo));
}
function estadoStock(id: number): 'ok' | 'warn' | 'bad' {
  const t = stockDe(id);
  if (t <= 0) return 'bad';
  if (t <= umbralDe(id)) return 'warn';
  return 'ok';
}
function estadoLabel(id: number): string {
  const e = estadoStock(id);
  return e === 'bad' ? 'Agotado' : e === 'warn' ? 'Bajo' : 'OK';
}
function comprasLabel(id: number): string {
  const n = comprasDe(id).length;
  return n === 0 ? 'Sin compras' : `${n} compra${n === 1 ? '' : 's'}`;
}

// ---- Medicamento ----
const medicamentoAbierto = ref(false);
const medicamentoEditando = ref<Medicamento | null>(null);
const medNombre = ref('');
const medMg = ref<number | null>(null);
const medUnidad = ref('mg');

function abrirMedicamento(m: Medicamento | null) {
  medicamentoEditando.value = m;
  medNombre.value = m?.nombre ?? '';
  medMg.value = m?.miligramos ?? null;
  medUnidad.value = m?.unidad ?? 'mg';
  medicamentoAbierto.value = true;
}

async function guardarMedicamento() {
  const nombre = medNombre.value.trim();
  const mg = medMg.value ?? 0;
  const unidad = medUnidad.value.trim() || 'mg';
  if (medicamentoEditando.value) {
    await store.actualizarMedicamento(medicamentoEditando.value.id, nombre, mg, unidad);
  } else {
    await store.agregarMedicamento(nombre, mg, unidad);
  }
  medicamentoAbierto.value = false;
}

function eliminarMedicamento(m: Medicamento) {
  $q.dialog({
    title: 'Eliminar medicamento',
    message: `¿Eliminar ${nombreMedicamento(m)}? Se perderán sus compras y consumo.`,
    ok: { label: 'Eliminar', color: 'negative' },
    cancel: { label: 'Cancelar', color: 'grey' },
  }).onOk(() => {
    void store.eliminarMedicamento(m.id);
  });
}

// ---- Compra ----
const compraAbierta = ref(false);
const compraMedicamento = ref<Medicamento | null>(null);
const compraMedicamentoId = ref<number | null>(null);
const compraCantidad = ref<number | null>(null);
const compraCajas = ref<number | null>(1);
const compraLaboratorio = ref('');
const compraPrecio = ref<number | null>(null);
const compraPrecioBs = ref<number | null>(null);
const compraTasa = ref(0);
const compraFarmacia = ref('');
const compraFecha = ref(hoyISO());

// Controla qué campo editó el usuario por última vez ('$' o 'bs')
const ultimoPrecio = ref<'$' | 'bs'>('$');
let sincronizando = false;

function aNumero(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

// $ -> Bs
watch(compraPrecio, (raw) => {
  if (sincronizando) return;
  const v = aNumero(raw);
  sincronizando = true;
  if (v != null) {
    ultimoPrecio.value = '$';
    compraPrecioBs.value = redondear(v * store.tasaBcv);
  } else {
    compraPrecioBs.value = null;
  }
  sincronizando = false;
});

// Bs -> $
watch(compraPrecioBs, (raw) => {
  if (sincronizando) return;
  const v = aNumero(raw);
  sincronizando = true;
  if (v != null && store.tasaBcv > 0) {
    ultimoPrecio.value = 'bs';
    compraPrecio.value = redondear(v / store.tasaBcv);
  } else if (v == null) {
    compraPrecio.value = null;
  }
  sincronizando = false;
});

// Tasa: se guarda globalmente y recalcula según el último campo editado
watch(compraTasa, (raw) => {
  const v = aNumero(raw);
  if (v == null || v <= 0) return;
  if (v !== store.tasaBcv) {
    void store.actualizarTasaBcv(v);
  }
  if (sincronizando) return;
  sincronizando = true;
  if (ultimoPrecio.value === 'bs' && compraPrecioBs.value != null) {
    compraPrecio.value = redondear(aNumero(compraPrecioBs.value)! / v);
  } else if (compraPrecio.value != null) {
    compraPrecioBs.value = redondear(aNumero(compraPrecio.value)! * v);
  }
  sincronizando = false;
});

const medicamentoOpciones = computed(() =>
  store.medicamentos.map((m) => ({
    label: nombreMedicamento(m),
    value: m.id,
  })),
);

const totalTabletasForm = computed(() => {
  const cajas = Number(compraCajas.value) || 0;
  const porCaja = Number(compraCantidad.value) || 0;
  return cajas * porCaja;
});

const precioTotalForm = computed(() => {
  const unitario = Number(compraPrecio.value) || 0;
  const cajas = Number(compraCajas.value) || 0;
  return unitario * cajas;
});

function abrirCompra(m: Medicamento | null) {
  compraMedicamento.value = m;
  compraMedicamentoId.value = m ? m.id : null;
  compraCantidad.value = null;
  compraCajas.value = 1;
  compraLaboratorio.value = '';
  compraPrecio.value = null;
  compraPrecioBs.value = null;
  compraTasa.value = store.tasaBcv;
  compraFarmacia.value = '';
  compraFecha.value = hoyISO();
  ultimoPrecio.value = '$';
  compraAbierta.value = true;
}

async function guardarCompra() {
  const unitario = Number(compraPrecio.value) || 0;
  const cajas = Number(compraCajas.value) || 1;
  await store.agregarCompra({
    medicamentoId: compraMedicamentoId.value!,
    cantidadTabletas: Number(compraCantidad.value) || 0,
    cantidadCajas: cajas,
    laboratorio: compraLaboratorio.value.trim(),
    precioUnitario: unitario,
    precioTotal: unitario * cajas,
    farmacia: compraFarmacia.value.trim(),
    fechaCompra: compraFecha.value || hoyISO(),
  });
  compraAbierta.value = false;
}

async function eliminarCompra(id?: number) {
  if (id == null) return;
  await store.eliminarCompra(id);
}

// ---- Detalle de compra ----
const detalleAbierto = ref(false);
const compraDetalle = ref<Compra | null>(null);

function abrirDetalle(c: Compra) {
  compraDetalle.value = c;
  detalleAbierto.value = true;
}

// ---- Compras de un medicamento ----
const comprasAbierto = ref(false);
const medicamentoCompras = ref<Medicamento | null>(null);

function abrirCompras(m: Medicamento) {
  medicamentoCompras.value = m;
  comprasAbierto.value = true;
}

// ---- Conteo ----
const conteoAbierto = ref(false);
const conteoMedicamento = ref<Medicamento | null>(null);
const conteoValor = ref<number | null>(null);
const conteoNota = ref('');

function abrirConteo(m: Medicamento) {
  conteoMedicamento.value = m;
  conteoValor.value = realDe(m.id);
  conteoNota.value = '';
  conteoAbierto.value = true;
}

async function guardarConteo() {
  if (conteoMedicamento.value && conteoValor.value != null) {
    await store.registrarConteo(
      conteoMedicamento.value.id,
      conteoValor.value,
      conteoNota.value,
    );
  }
  conteoAbierto.value = false;
}
</script>
