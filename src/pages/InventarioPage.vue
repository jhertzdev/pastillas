<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Inventario</h1>
        </div>
        <div class="head-actions">
          <q-btn
            outline
            no-caps
            color="primary"
            icon="receipt_long"
            label="Compras"
            @click="ticketsAbierto = true"
          />
          <q-btn
            color="primary"
            unelevated
            no-caps
            icon="add"
            label="Agregar medicamento"
            @click="abrirMedicamento(null)"
          />
        </div>
      </header>

      <template v-if="store.medicamentos.length">
      <div class="table-scroll">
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
                <div v-if="desdeTexto(m.id)" class="text-faint" style="font-size: 0.6875rem">
                  {{ desdeTexto(m.id) }}
                </div>
              </td>
              <td>
                <div class="stockcell">
                  <span class="stocknum num">{{ stockDe(m.id) }}</span>
                  <span class="status" :class="'status--' + estadoStock(m.id)">
                    {{ estadoLabel(m.id) }}
                  </span>
                </div>
              </td>
              <td class="num-c">
                <span class="num">{{ realDe(m.id) }}</span>
                <div class="text-faint" style="font-size: 0.6875rem">{{ realEstado(m.id) }}</div>
              </td>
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
                  <q-btn flat dense round icon="history" color="primary" aria-label="Historial" @click="abrirHistorial(m)">
                    <q-tooltip>Historial</q-tooltip>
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

        <div class="card-list">
          <div v-for="m in store.medicamentos" :key="m.id" class="mcard">
            <div class="mcard__head">
              <span class="med-name">{{ nombreMedicamento(m) }}</span>
              <span class="status" :class="'status--' + estadoStock(m.id)">{{ estadoLabel(m.id) }}</span>
            </div>
            <div v-if="desdeTexto(m.id)" class="text-faint" style="font-size: 0.75rem">
              {{ desdeTexto(m.id) }}
            </div>
            <div class="mcard__row">
              <span class="text-soft">
                Stock <b class="num">{{ stockDe(m.id) }}</b> · real <b class="num">{{ realDe(m.id) }}</b>
              </span>
              <q-btn flat dense no-caps color="primary" :label="comprasLabel(m.id)" @click="abrirCompras(m)" />
            </div>
            <div class="text-faint" style="font-size: 0.75rem">{{ realEstado(m.id) }}</div>
            <div class="mcard__actions">
              <q-btn flat dense round icon="add_shopping_cart" color="primary" aria-label="Registrar compra" @click="abrirCompra(m)" />
              <q-btn flat dense round icon="fact_check" color="primary" aria-label="Conteo real" @click="abrirConteo(m)" />
              <q-btn flat dense round icon="history" color="primary" aria-label="Historial" @click="abrirHistorial(m)" />
              <q-btn flat dense round icon="edit" color="grey-8" aria-label="Editar" @click="abrirMedicamento(m)" />
              <q-btn flat dense round icon="delete" color="negative" aria-label="Eliminar" @click="eliminarMedicamento(m)" />
            </div>
          </div>
        </div>
      </template>

      <div v-else class="empty">
        <q-icon name="inventory_2" size="22px" />
        <p>No hay medicamentos. Agrega el primero.</p>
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
      <q-card class="compra-card">
        <q-card-section>
          <div class="text-h6">
            {{ compraEditando ? 'Editar línea' : ticketEditando ? 'Editar compra' : 'Registrar compra' }}
          </div>
          <div
            v-if="compraEditando && ticketDeLinea && ticketDeLinea.lineas.length > 1"
            class="linea-ticket-note"
          >
            <q-icon name="receipt_long" size="18px" class="linea-ticket-note__icon" />
            <span class="linea-ticket-note__text">
              Esta línea pertenece a una compra de
              {{ ticketDeLinea.lineas.length }} medicamentos.
            </span>
            <q-btn
              flat
              dense
              no-caps
              color="primary"
              icon="edit"
              label="Editar toda la compra"
              class="linea-ticket-note__btn"
              @click="editarTicketDeLinea"
            />
          </div>
        </q-card-section>
        <q-card-section class="q-pt-none compra-body">
          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-6">
              <q-input v-model="compraFarmacia" label="Farmacia" filled />
            </div>
            <div class="col-6">
              <q-input v-model="compraFecha" label="Fecha de compra" filled type="date" />
            </div>
          </div>

          <q-input
            v-model.number="compraTasa"
            type="number"
            label="Tasa BCV (Bs/$)"
            filled
            min="0"
            hint="1 $ = ? Bs"
            class="q-mb-sm"
          />

          <RenglonCompra
            v-for="(r, i) in renglones"
            :key="r.id"
            v-model="renglones[i]!"
            :tasa="compraTasa || 0"
            :medicamento-opciones="medicamentoOpciones"
            :index="i"
            :removible="renglones.length > 1 && !compraEditando"
            :simple="!!compraEditando"
            @remove="quitarRenglon(i)"
          />

          <q-btn
            v-if="!compraEditando"
            outline
            no-caps
            color="primary"
            icon="add"
            label="Agregar medicamento"
            class="q-mb-sm"
            @click="agregarRenglon"
          />

          <div class="compra-total">
            <span>Total de la compra</span>
            <span class="num">${{ totalCompra.toFixed(2) }}</span>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" color="grey" v-close-popup />
          <q-btn
            unelevated
            no-caps
            label="Guardar"
            color="primary"
            :disable="!esCompraValida"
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
          <q-btn flat no-caps label="Editar" color="primary" @click="abrirEditarCompra(compraDetalle)" />
          <q-btn flat label="Cerrar" color="grey" v-close-popup />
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
                  <b class="num">{{ totalTabletasDe(c) }}</b> {{ totalTabletasDe(c) === 1 ? 'tableta' : 'tabletas' }}
                  · ${{ c.precioUnitario.toFixed(2) }}/caja
                </q-item-label>
                <q-item-label caption>
                  {{ c.cantidadCajas || 1 }} × {{ c.cantidadTabletas }}
                  · {{ c.farmacia || '—' }} · {{ c.fechaCompra }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <div class="row items-center q-gutter-xs">
                  <span class="num" style="font-weight: 650">${{ c.precioTotal.toFixed(2) }}</span>
                  <q-btn
                    dense
                    flat
                    round
                    icon="edit"
                    color="primary"
                    aria-label="Editar compra"
                    @click.stop="abrirEditarCompra(c)"
                  />
                  <q-btn
                    dense
                    flat
                    round
                    icon="delete"
                    color="negative"
                    aria-label="Eliminar compra"
                    @click.stop="eliminarCompra(c.id)"
                  />
                </div>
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
            Debería haber <b class="num">{{ stockDe(conteoMedicamento.id) }}</b>.
          </div>
          <div
            v-if="deltaConteo !== null"
            class="count-delta"
            :class="deltaConteo === 0 ? 'count-delta--ok' : 'count-delta--warn'"
          >
            <template v-if="deltaConteo === 0">Cuadra exacto</template>
            <template v-else-if="deltaConteo > 0">Sobran {{ deltaConteo }}</template>
            <template v-else>Faltan {{ Math.abs(deltaConteo) }}</template>
          </div>
          <q-input
            v-model.number="conteoValor"
            type="number"
            label="Tabletas reales"
            filled
            min="0"
            autofocus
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

    <HistorialDialog v-model="historialAbierto" :medicamento="medicamentoHistorial" />

    <!-- Diálogo: compras agrupadas (tickets) -->
    <q-dialog v-model="ticketsAbierto">
      <q-card class="tickets-card">
        <q-card-section>
          <div class="text-soft text-caption">Compras</div>
          <div class="tickets-title">Tickets</div>
        </q-card-section>
        <q-card-section class="q-pt-none tickets-body">
          <div v-if="tickets.length" class="tickets-list">
            <div v-for="t in tickets" :key="t.ordenId" class="ticket">
              <div class="ticket__head">
                <div>
                  <div class="med-name">{{ t.farmacia || '—' }}</div>
                  <div class="text-faint" style="font-size: 0.75rem">
                    {{ t.fechaCompra }} · {{ t.lineas.length }}
                    {{ t.lineas.length === 1 ? 'medicamento' : 'medicamentos' }}
                  </div>
                </div>
                <span class="num" style="font-weight: 650">${{ t.total.toFixed(2) }}</span>
              </div>
              <div class="ticket__lineas">
                <div v-for="c in t.lineas" :key="c.id" class="ticket__linea text-soft">
                  {{ nombreMedicamentoPorId(c.medicamentoId) }} · {{ totalTabletasDe(c) }}
                  {{ totalTabletasDe(c) === 1 ? 'tableta' : 'tabletas' }} · ${{ c.precioTotal.toFixed(2) }}
                </div>
              </div>
              <div class="ticket__actions">
                <q-btn
                  dense
                  flat
                  no-caps
                  color="primary"
                  icon="edit"
                  label="Editar compra"
                  @click="abrirEditarTicket(t)"
                />
                <q-btn
                  dense
                  flat
                  no-caps
                  color="negative"
                  icon="delete"
                  label="Eliminar compra"
                  @click="confirmarEliminarTicket(t)"
                />
              </div>
            </div>
          </div>
          <div v-else class="empty">
            <q-icon name="receipt_long" size="22px" />
            <p>Sin compras registradas.</p>
          </div>
        </q-card-section>
        <q-card-actions class="tickets-actions">
          <q-btn
            flat
            no-caps
            label="Nueva compra"
            color="primary"
            icon="add"
            @click="ticketsAbierto = false; abrirCompra(null)"
          />
          <q-btn flat no-caps label="Cerrar" color="grey" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { hoyISO, parseISO, fechaCorta } from '@/services/fechas';
import HistorialDialog from '@/components/HistorialDialog.vue';
import RenglonCompra, { type RenglonDraft } from '@/components/RenglonCompra.vue';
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
function tieneRecetaActiva(id: number): boolean {
  return store.recetasActivas.some((r) => r.medicamentoId === id);
}
function estadoStock(id: number): 'ok' | 'warn' | 'bad' | 'muted' {
  if (!tieneRecetaActiva(id)) return 'muted';
  const t = stockDe(id);
  if (t <= 0) return 'bad';
  if (t <= umbralDe(id)) return 'warn';
  return 'ok';
}
function estadoLabel(id: number): string {
  const e = estadoStock(id);
  if (e === 'muted') return 'Sin receta activa';
  if (e === 'bad') return 'Agotado';
  if (e === 'warn') return 'Bajo stock';
  return 'Disponible';
}
function diasDesde(fecha: string): number {
  const a = parseISO(hoyISO());
  const b = parseISO(fecha);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}
function realEstado(id: number): string {
  const uc = store.stock.get(id)?.ultimoConteo;
  if (!uc) return 'sin contar';
  const d = diasDesde(uc.fecha);
  const cuando = d <= 0 ? 'contado hoy' : `contado hace ${d} d`;
  const dif = uc.diferencia;
  return dif === 0 ? cuando : `${cuando} · ajustó ${dif > 0 ? '+' : ''}${dif}`;
}

function desdeTexto(id: number): string {
  const rs = store.recetasActivas.filter((r) => r.medicamentoId === id);
  if (!rs.length) return '';
  const inicio = rs.map((r) => r.fechaInicio).sort()[0];
  return inicio ? `desde el ${fechaCorta(inicio)}` : '';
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

// ---- Compra (ticket con varios medicamentos) ----
const compraAbierta = ref(false);
const compraEditando = ref<Compra | null>(null);
const ticketEditando = ref<TicketCompra | null>(null);
const compraFarmacia = ref('');
const compraFecha = ref(hoyISO());
const compraTasa = ref(0);
const renglones = ref<RenglonDraft[]>([]);

function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

function nuevoRenglon(medicamentoId: number | null = null): RenglonDraft {
  return {
    id: crypto.randomUUID(),
    medicamentoId,
    cajas: null,
    tabletasPorCaja: null,
    laboratorio: '',
    precioUnitario: null,
    precioBs: null,
  };
}

function agregarRenglon() {
  renglones.value.push(nuevoRenglon());
}

function quitarRenglon(i: number) {
  renglones.value.splice(i, 1);
}

// La tasa se guarda globalmente
watch(compraTasa, (v) => {
  const n = Number(v) || 0;
  if (n > 0 && n !== store.tasaBcv) void store.actualizarTasaBcv(n);
});

const medicamentoOpciones = computed(() =>
  store.medicamentos.map((m) => ({
    label: nombreMedicamento(m),
    value: m.id,
  })),
);

const totalCompra = computed(() =>
  renglones.value.reduce(
    (sum, r) => sum + (Number(r.precioUnitario) || 0) * (Number(r.cajas) || 0),
    0,
  ),
);

const esCompraValida = computed(
  () =>
    renglones.value.length > 0 &&
    renglones.value.every(
      (r) =>
        r.medicamentoId != null &&
        Number(r.cajas) > 0 &&
        Number(r.tabletasPorCaja) > 0,
    ),
);

function abrirCompra(m: Medicamento | null) {
  compraEditando.value = null;
  ticketEditando.value = null;
  compraFarmacia.value = '';
  compraFecha.value = hoyISO();
  compraTasa.value = store.tasaBcv;
  renglones.value = [nuevoRenglon(m ? m.id : null)];
  compraAbierta.value = true;
}

function abrirEditarCompra(c: Compra | null) {
  if (!c) return;
  compraEditando.value = c;
  ticketEditando.value = null;
  compraFarmacia.value = c.farmacia;
  compraFecha.value = c.fechaCompra;
  compraTasa.value = store.tasaBcv;
  renglones.value = [
    {
      id: crypto.randomUUID(),
      medicamentoId: c.medicamentoId,
      cajas: c.cantidadCajas || 1,
      tabletasPorCaja: c.cantidadTabletas,
      laboratorio: c.laboratorio,
      precioUnitario: c.precioUnitario,
      precioBs:
        store.tasaBcv > 0 ? redondear(c.precioUnitario * store.tasaBcv) : null,
    },
  ];
  detalleAbierto.value = false;
  comprasAbierto.value = false;
  compraAbierta.value = true;
}

function abrirEditarTicket(t: TicketCompra) {
  ticketEditando.value = t;
  compraEditando.value = null;
  compraFarmacia.value = t.farmacia;
  compraFecha.value = t.fechaCompra;
  compraTasa.value = store.tasaBcv;
  renglones.value = t.lineas.map((c) => ({
    id: crypto.randomUUID(),
    compraId: c.id,
    medicamentoId: c.medicamentoId,
    cajas: c.cantidadCajas || 1,
    tabletasPorCaja: c.cantidadTabletas,
    laboratorio: c.laboratorio,
    precioUnitario: c.precioUnitario,
    precioBs:
      store.tasaBcv > 0 ? redondear(c.precioUnitario * store.tasaBcv) : null,
  }));
  ticketsAbierto.value = false;
  detalleAbierto.value = false;
  comprasAbierto.value = false;
  compraAbierta.value = true;
}

async function guardarCompra() {
  if (compraEditando.value) {
    const r = renglones.value[0];
    if (!r) return;
    const unitario = Number(r.precioUnitario) || 0;
    const cajas = Number(r.cajas) || 1;
    await store.actualizarCompra(compraEditando.value.id, {
      medicamentoId: r.medicamentoId!,
      cantidadTabletas: Number(r.tabletasPorCaja) || 0,
      cantidadCajas: cajas,
      laboratorio: r.laboratorio.trim(),
      precioUnitario: unitario,
      precioTotal: unitario * cajas,
      farmacia: compraFarmacia.value.trim(),
      fechaCompra: compraFecha.value || hoyISO(),
    });
  } else if (ticketEditando.value) {
    const filas = renglones.value.map((r) => {
      const unitario = Number(r.precioUnitario) || 0;
      const cajas = Number(r.cajas) || 1;
      return {
        compraId: r.compraId ?? null,
        medicamentoId: r.medicamentoId!,
        cantidadTabletas: Number(r.tabletasPorCaja) || 0,
        cantidadCajas: cajas,
        laboratorio: r.laboratorio.trim(),
        precioUnitario: unitario,
        precioTotal: unitario * cajas,
      };
    });
    await store.guardarCompraTicket(
      ticketEditando.value.ordenId,
      filas,
      compraFarmacia.value.trim(),
      compraFecha.value || hoyISO(),
    );
  } else {
    const filas = renglones.value.map((r) => {
      const unitario = Number(r.precioUnitario) || 0;
      const cajas = Number(r.cajas) || 1;
      return {
        medicamentoId: r.medicamentoId!,
        cantidadTabletas: Number(r.tabletasPorCaja) || 0,
        cantidadCajas: cajas,
        laboratorio: r.laboratorio.trim(),
        precioUnitario: unitario,
        precioTotal: unitario * cajas,
      };
    });
    await store.agregarCompra(
      filas,
      compraFarmacia.value.trim(),
      compraFecha.value || hoyISO(),
    );
  }
  compraEditando.value = null;
  ticketEditando.value = null;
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

// ---- Historial ----
const historialAbierto = ref(false);
const medicamentoHistorial = ref<Medicamento | null>(null);

function abrirHistorial(m: Medicamento) {
  medicamentoHistorial.value = m;
  historialAbierto.value = true;
}

// ---- Tickets (compras agrupadas por ordenId) ----
const ticketsAbierto = ref(false);

interface TicketCompra {
  ordenId: string;
  farmacia: string;
  fechaCompra: string;
  lineas: Compra[];
  total: number;
}

const tickets = computed<TicketCompra[]>(() => {
  const map = new Map<string, TicketCompra>();
  for (const c of store.compras) {
    const key = c.ordenId || `o-${c.id}`;
    let t = map.get(key);
    if (!t) {
      t = {
        ordenId: key,
        farmacia: c.farmacia,
        fechaCompra: c.fechaCompra,
        lineas: [],
        total: 0,
      };
      map.set(key, t);
    }
    t.lineas.push(c);
    t.total += c.precioTotal;
  }
  return Array.from(map.values()).sort((a, b) =>
    b.fechaCompra.localeCompare(a.fechaCompra),
  );
});

// Ticket al que pertenece la línea que se está editando
const ticketDeLinea = computed<TicketCompra | null>(() => {
  if (!compraEditando.value) return null;
  const ordenId = compraEditando.value.ordenId;
  return tickets.value.find((t) => t.ordenId === ordenId) ?? null;
});

function editarTicketDeLinea() {
  const t = ticketDeLinea.value;
  if (t) abrirEditarTicket(t);
}

function confirmarEliminarTicket(t: TicketCompra) {
  $q.dialog({
    title: 'Eliminar compra',
    message: `¿Eliminar esta compra (${t.lineas.length} medicamento(s))? Se descontará del stock.`,
    ok: { label: 'Eliminar', color: 'negative' },
    cancel: { label: 'Cancelar', color: 'grey' },
  }).onOk(() => {
    void store.eliminarCompraCompleta(t.ordenId);
  });
}

// ---- Conteo ----
const conteoAbierto = ref(false);
const conteoMedicamento = ref<Medicamento | null>(null);
const conteoValor = ref<number | null>(null);
const conteoNota = ref('');

function abrirConteo(m: Medicamento) {
  conteoMedicamento.value = m;
  conteoValor.value = null;
  conteoNota.value = '';
  conteoAbierto.value = true;
}

const deltaConteo = computed<number | null>(() => {
  if (conteoValor.value == null || !conteoMedicamento.value) return null;
  return Math.round(conteoValor.value) - stockDe(conteoMedicamento.value.id);
});

async function guardarConteo() {
  if (conteoMedicamento.value && conteoValor.value != null) {
    const id = conteoMedicamento.value.id;
    const esperado = stockDe(id);
    const real = Math.max(0, Math.round(conteoValor.value));
    await store.registrarConteo(id, real, conteoNota.value);
    const diff = real - esperado;
    $q.notify({
      type: diff === 0 ? 'positive' : 'warning',
      message:
        diff === 0
          ? `Conteo guardado: ${real} · cuadra con lo esperado`
          : `Conteo guardado: ${real} · esperado ${esperado} · ${diff > 0 ? '+' : ''}${diff}`,
      position: 'top',
    });
  }
  conteoAbierto.value = false;
}
</script>
