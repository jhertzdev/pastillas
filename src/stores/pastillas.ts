import { defineStore } from 'pinia';
import { db } from '@/db/db';
import {
  procesarHastaHoy,
  reprocesarHoy,
  regenerarRangoReceta,
  calcularStock,
  consumoEnFecha,
  exportarDatos,
  importarDatos,
} from '@/services/inventario';
import { compararISO, hoyISO, sumarDias } from '@/services/fechas';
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

interface RenglonCompraInput {
  medicamentoId: number;
  cantidadTabletas: number;
  cantidadCajas: number;
  laboratorio: string;
  precioUnitario: number;
  precioTotal: number;
}

interface RenglonTicketInput extends RenglonCompraInput {
  /** id de la fila existente a actualizar; null si es un renglón nuevo */
  compraId: number | null;
}

interface NuevaReceta {
  id?: number;
  pacienteId: number;
  medicamentoId: number;
  observaciones: string;
  fechaInicio: string;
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
    async agregarCompra(
      renglones: RenglonCompraInput[],
      farmacia: string,
      fechaCompra: string,
    ) {
      const ordenId = crypto.randomUUID();
      const ahora = new Date().toISOString();
      const filas = renglones.map((r) => ({
        ...r,
        ordenId,
        farmacia,
        fechaCompra: fechaCompra || hoyISO(),
        creadoEn: ahora,
      }));
      await db.compras.bulkAdd(filas);
      await this.cargarTodo();
    },
    /**
     * Guarda un ticket completo: actualiza los renglones existentes,
     * agrega los nuevos y borra los que se quitaron.
     */
    async guardarCompraTicket(
      ordenId: string,
      renglones: RenglonTicketInput[],
      farmacia: string,
      fechaCompra: string,
    ) {
      const ahora = new Date().toISOString();
      const existentes = await db.compras
        .where('ordenId')
        .equals(ordenId)
        .toArray();

      const idsMantener = new Set(
        renglones
          .map((r) => r.compraId)
          .filter((id): id is number => id != null),
      );
      const aBorrar = existentes
        .filter((c) => !idsMantener.has(c.id))
        .map((c) => c.id);
      if (aBorrar.length > 0) await db.compras.bulkDelete(aBorrar);

      for (const r of renglones) {
        const fila = {
          medicamentoId: r.medicamentoId,
          cantidadTabletas: r.cantidadTabletas,
          cantidadCajas: r.cantidadCajas,
          laboratorio: r.laboratorio,
          precioUnitario: r.precioUnitario,
          precioTotal: r.precioTotal,
          farmacia,
          fechaCompra: fechaCompra || hoyISO(),
        };
        if (r.compraId != null) {
          await db.compras.update(r.compraId, fila);
        } else {
          await db.compras.add({ ...fila, ordenId, creadoEn: ahora });
        }
      }
      await this.cargarTodo();
    },
    async actualizarCompra(id: number, c: NuevaCompra) {
      await db.compras.update(id, {
        medicamentoId: c.medicamentoId,
        cantidadTabletas: c.cantidadTabletas,
        cantidadCajas: c.cantidadCajas,
        laboratorio: c.laboratorio,
        precioUnitario: c.precioUnitario,
        precioTotal: c.precioTotal,
        farmacia: c.farmacia,
        fechaCompra: c.fechaCompra || hoyISO(),
      });
      await this.cargarTodo();
    },
    async eliminarCompra(id: number) {
      await db.compras.delete(id);
      await this.cargarTodo();
    },
    async eliminarCompraCompleta(ordenId: string) {
      await db.compras.where('ordenId').equals(ordenId).delete();
      await this.cargarTodo();
    },

    // ---- Recetas ----
    async agregarReceta(r: NuevaReceta) {
      const ahora = new Date().toISOString();
      const id = await db.recetas.add({
        pacienteId: r.pacienteId,
        medicamentoId: r.medicamentoId,
        observaciones: r.observaciones,
        fechaInicio: r.fechaInicio,
        estado: r.estado,
        fechaReactivacion: r.fechaReactivacion,
        umbralStockBajo: r.umbralStockBajo,
        horarios: r.horarios,
        creadoEn: ahora,
        actualizadoEn: ahora,
      });
      const hoy = hoyISO();
      if (compararISO(r.fechaInicio, hoy) < 0) {
        // Backfill: cuenta desde el inicio real hasta hoy
        await regenerarRangoReceta(id, r.fechaInicio, hoy);
      } else {
        await reprocesarHoy();
      }
      await this.cargarTodo();
    },

    async actualizarReceta(r: NuevaReceta) {
      if (r.id == null) return;
      const id = r.id;
      const vieja = await db.recetas.get(id);
      await db.recetas.update(id, {
        pacienteId: r.pacienteId,
        medicamentoId: r.medicamentoId,
        observaciones: r.observaciones,
        fechaInicio: r.fechaInicio,
        estado: r.estado,
        fechaReactivacion: r.fechaReactivacion,
        umbralStockBajo: r.umbralStockBajo,
        horarios: r.horarios,
        actualizadoEn: new Date().toISOString(),
      });

      const hoy = hoyISO();
      if (vieja) {
        if (r.medicamentoId !== vieja.medicamentoId) {
          // Cambió el medicamento: regenerar todo el historial de la receta
          await regenerarRangoReceta(id, r.fechaInicio, hoy);
        } else if (r.fechaInicio !== vieja.fechaInicio) {
          // Ajustar solo el borde que cambió, preservando el historial intermedio
          if (compararISO(r.fechaInicio, vieja.fechaInicio) < 0) {
            await regenerarRangoReceta(
              id,
              r.fechaInicio,
              sumarDias(vieja.fechaInicio, -1),
            );
          } else {
            await regenerarRangoReceta(
              id,
              vieja.fechaInicio,
              sumarDias(r.fechaInicio, -1),
            );
          }
        }
      }

      await reprocesarHoy();
      await this.cargarTodo();
    },

    async eliminarReceta(id: number) {
      await db.recetas.delete(id);
      await db.consumoDiario.where('recetaId').equals(id).delete();
      await reprocesarHoy();
      await this.cargarTodo();
    },

    // ---- Consumo manual ----
    async guardarConsumoDia(medicamentoId: number, fecha: string, tabletas: number) {
      await db.consumoDiario
        .where('medicamentoId')
        .equals(medicamentoId)
        .filter((c) => c.fecha === fecha)
        .delete();
      if (tabletas > 0) {
        await db.consumoDiario.add({
          fecha,
          medicamentoId,
          recetaId: null,
          tabletas,
          origen: 'manual',
        });
      }
      await this.cargarTodo();
    },
    async eliminarConsumoDia(medicamentoId: number, fecha: string) {
      await db.consumoDiario
        .where('medicamentoId')
        .equals(medicamentoId)
        .filter((c) => c.fecha === fecha)
        .delete();
      await this.cargarTodo();
    },
    async reiniciarConsumo(
      medicamentoId: number,
      desde: 'hoy' | 'inicio' = 'hoy',
    ) {
      await db.consumoDiario
        .where('medicamentoId')
        .equals(medicamentoId)
        .delete();
      await db.ajustesStock
        .where('medicamentoId')
        .equals(medicamentoId)
        .delete();

      if (desde === 'inicio') {
        // Recalcula el consumo completo desde el inicio de cada receta activa.
        // Las recetas inactivas (pausadas/suspendidas) no generan consumo.
        const recetas = await db.recetas
          .where('medicamentoId')
          .equals(medicamentoId)
          .toArray();
        const hoy = hoyISO();
        for (const r of recetas) {
          if (r.estado === 'activo') {
            await regenerarRangoReceta(r.id, r.fechaInicio, hoy);
          }
        }
      } else {
        // Recalcula solo la dosis de HOY según las recetas activas.
        await reprocesarHoy();
      }
      await this.cargarTodo();
    },

    /**
     * Salta (o reanuda) la dosis de HOY de un medicamento.
     * Saltar = registrar un consumo manual de 0 tabletas para hoy, que el
     * motor respeta y no vuelve a generar automáticamente.
     * Reanudar = quitar ese 0 manual y regenerar la dosis de hoy.
     */
    async saltarHoy(medicamentoId: number, saltar = true) {
      const fecha = hoyISO();
      if (saltar) {
        await db.consumoDiario
          .where('medicamentoId')
          .equals(medicamentoId)
          .filter((c) => c.fecha === fecha)
          .delete();
        await db.consumoDiario.add({
          fecha,
          medicamentoId,
          recetaId: null,
          tabletas: 0,
          origen: 'manual',
        });
      } else {
        await db.consumoDiario
          .where('medicamentoId')
          .equals(medicamentoId)
          .filter((c) => c.fecha === fecha && c.origen === 'manual')
          .delete();
        await reprocesarHoy();
      }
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
