import { defineStore } from 'pinia';
import { db } from '@/db/db';
import {
  procesarHastaHoy,
  reprocesarHoy,
  calcularStock,
  consumoEnFecha,
  exportarDatos,
  importarDatos,
} from '@/services/inventario';
import { hoyISO } from '@/services/fechas';
import type {
  Paciente,
  Medicamento,
  Compra,
  Receta,
  ConsumoDiario,
  AjusteStock,
  Horario,
  EstadoReceta,
  StockInfo,
  AlertaStock,
} from '@/types';

interface NuevaCompra {
  medicamentoId: number;
  cantidadTabletas: number;
  cantidadCajas: number;
  laboratorio: string;
  precioUnitario: number;
  precioTotal: number;
  farmacia: string;
  fechaCompra: string;
}

interface NuevaReceta {
  id?: number;
  pacienteId: number;
  medicamentoId: number;
  observaciones: string;
  estado: EstadoReceta;
  fechaReactivacion: string | null;
  umbralStockBajo: number;
  horarios: Horario[];
}

export const usePastillasStore = defineStore('pastillas', {
  state: () => ({
    cargando: false,
    ultimaFechaProcesada: null as string | null,
    tasaBcv: 0,
    pacientes: [] as Paciente[],
    medicamentos: [] as Medicamento[],
    compras: [] as Compra[],
    recetas: [] as Receta[],
    consumo: [] as ConsumoDiario[],
    ajustes: [] as AjusteStock[],
  }),

  getters: {
    stock(state): Map<number, StockInfo> {
      return calcularStock(
        state.medicamentos,
        state.compras,
        state.consumo,
        state.ajustes,
      );
    },

    consumoHoy(state): Map<number, number> {
      return consumoEnFecha(state.consumo, hoyISO());
    },

    recetasActivas(state): Receta[] {
      return state.recetas.filter((r) => r.estado === 'activo');
    },

    alertaStockBajo(): AlertaStock[] {
      const alertas: AlertaStock[] = [];
      for (const r of this.recetas) {
        if (r.estado !== 'activo') continue;
        const s = this.stock.get(r.medicamentoId);
        const medicamento = this.medicamentos.find((m) => m.id === r.medicamentoId);
        if (!s || !medicamento) continue;
        if (s.teorico <= r.umbralStockBajo) {
          alertas.push({
            receta: r,
            medicamento,
            stockTeorico: s.teorico,
            umbral: r.umbralStockBajo,
            agotado: s.teorico <= 0,
          });
        }
      }
      return alertas;
    },
  },

  actions: {
    async inicializar() {
      this.cargando = true;
      try {
        await procesarHastaHoy();
        await this.cargarTodo();
      } finally {
        this.cargando = false;
      }
    },

    async cargarTodo() {
      const [
        pacientes,
        medicamentos,
        compras,
        recetas,
        consumo,
        ajustes,
        meta,
        config,
      ] = await Promise.all([
        db.pacientes.toArray(),
        db.medicamentos.toArray(),
        db.compras.toArray(),
        db.recetas.toArray(),
        db.consumoDiario.toArray(),
        db.ajustesStock.toArray(),
        db.meta.get('estado'),
        db.config.get('global'),
      ]);
      this.pacientes = pacientes;
      this.medicamentos = medicamentos;
      this.compras = compras;
      this.recetas = recetas;
      this.consumo = consumo;
      this.ajustes = ajustes;
      this.ultimaFechaProcesada = meta?.ultimaFechaProcesada ?? null;
      this.tasaBcv = config?.tasaBcv ?? 0;
    },

    // ---- Lookups ----
    medicamentoPorId(id: number): Medicamento | undefined {
      return this.medicamentos.find((m) => m.id === id);
    },
    pacientePorId(id: number): Paciente | undefined {
      return this.pacientes.find((p) => p.id === id);
    },
    recetaPorId(id: number): Receta | undefined {
      return this.recetas.find((r) => r.id === id);
    },
    nombreMedicamento(m: Medicamento): string {
      return `${m.nombre} ${m.miligramos} ${m.unidad}`;
    },

    // ---- Pacientes ----
    async agregarPaciente(nombre: string) {
      await db.pacientes.add({ nombre });
      await this.cargarTodo();
    },
    async actualizarPaciente(id: number, nombre: string) {
      await db.pacientes.update(id, { nombre });
      await this.cargarTodo();
    },
    async eliminarPaciente(id: number) {
      await db.pacientes.delete(id);
      await this.cargarTodo();
    },

    // ---- Medicamentos ----
    async agregarMedicamento(nombre: string, miligramos: number, unidad: string) {
      await db.medicamentos.add({ nombre, miligramos, unidad: unidad || 'mg' });
      await this.cargarTodo();
    },
    async actualizarMedicamento(
      id: number,
      nombre: string,
      miligramos: number,
      unidad: string,
    ) {
      await db.medicamentos.update(id, {
        nombre,
        miligramos,
        unidad: unidad || 'mg',
      });
      await this.cargarTodo();
    },
    async eliminarMedicamento(id: number) {
      await db.medicamentos.delete(id);
      await this.cargarTodo();
    },

    // ---- Compras ----
    async agregarCompra(c: NuevaCompra) {
      await db.compras.add({
        ...c,
        fechaCompra: c.fechaCompra || hoyISO(),
        creadoEn: new Date().toISOString(),
      });
      await this.cargarTodo();
    },
    async eliminarCompra(id: number) {
      await db.compras.delete(id);
      await this.cargarTodo();
    },

    // ---- Recetas ----
    async agregarReceta(r: NuevaReceta) {
      const ahora = new Date().toISOString();
      await db.recetas.add({
        pacienteId: r.pacienteId,
        medicamentoId: r.medicamentoId,
        observaciones: r.observaciones,
        estado: r.estado,
        fechaReactivacion: r.fechaReactivacion,
        umbralStockBajo: r.umbralStockBajo,
        horarios: r.horarios,
        creadoEn: ahora,
        actualizadoEn: ahora,
      });
      await reprocesarHoy();
      await this.cargarTodo();
    },

    async actualizarReceta(r: NuevaReceta) {
      if (r.id == null) return;
      await db.recetas.update(r.id, {
        pacienteId: r.pacienteId,
        medicamentoId: r.medicamentoId,
        observaciones: r.observaciones,
        estado: r.estado,
        fechaReactivacion: r.fechaReactivacion,
        umbralStockBajo: r.umbralStockBajo,
        horarios: r.horarios,
        actualizadoEn: new Date().toISOString(),
      });
      await reprocesarHoy();
      await this.cargarTodo();
    },

    async eliminarReceta(id: number) {
      await db.recetas.delete(id);
      await db.consumoDiario.where('recetaId').equals(id).delete();
      await reprocesarHoy();
      await this.cargarTodo();
    },

    /**
     * Pausa una receta hasta una fecha futura (se reactivará sola).
     * Es "hacia adelante": el día actual ya no se toca, deja de tomar mañana.
     */
    async pausarReceta(id: number, fechaReactivacion: string) {
      await db.recetas.update(id, {
        estado: 'inactivo',
        fechaReactivacion,
        actualizadoEn: new Date().toISOString(),
      });
      await this.cargarTodo();
    },

    /** Suspende indefinidamente (sin fecha de reactivación). Hacia adelante. */
    async suspenderReceta(id: number) {
      await db.recetas.update(id, {
        estado: 'inactivo',
        fechaReactivacion: null,
        actualizadoEn: new Date().toISOString(),
      });
      await this.cargarTodo();
    },

    /** Reactiva manualmente una receta (consume desde hoy). */
    async activarReceta(id: number) {
      await db.recetas.update(id, {
        estado: 'activo',
        fechaReactivacion: null,
        actualizadoEn: new Date().toISOString(),
      });
      await reprocesarHoy();
      await this.cargarTodo();
    },

    // ---- Conteo real ----
    async registrarConteo(medicamentoId: number, real: number, nota: string) {
      const s = this.stock.get(medicamentoId);
      const esperado = s ? s.teorico : 0;
      await db.ajustesStock.add({
        fecha: hoyISO(),
        medicamentoId,
        esperado,
        real,
        diferencia: real - esperado,
        nota,
      });
      await this.cargarTodo();
    },

    // ---- Configuración ----
    async actualizarTasaBcv(valor: number) {
      await db.config.put({ id: 'global', tasaBcv: valor });
      this.tasaBcv = valor;
    },

    // ---- Respaldo ----
    async exportar(): Promise<string> {
      return exportarDatos();
    },
    async importar(json: string) {
      await importarDatos(json);
      await reprocesarHoy();
      await this.cargarTodo();
    },
  },
});
