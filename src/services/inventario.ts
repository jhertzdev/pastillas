import { db } from '@/db/db';
import { hoyISO, sumarDias, diaSemana, compararISO } from '@/services/fechas';
import type {
  ISO8601,
  Receta,
  Medicamento,
  Compra,
  ConsumoDiario,
  AjusteStock,
  StockInfo,
  Paciente,
  MetaEstado,
  ConfigGlobal,
} from '@/types';

/**
 * Motor de inventario.
 *
 * El consumo se calcula por DÍA COMPLETO: no hay estados intermedios.
 * Cada día, por cada receta activa, se restan de una vez las tabletas de
 * todos los horarios que apliquen a ese día de la semana. Los horarios
 * (hora) son solo informativos.
 */

/** ¿La receta está activa en la fecha dada? */
export function estaActivaEn(receta: Receta, fecha: ISO8601): boolean {
  // No consume antes de la fecha de inicio
  if (compararISO(fecha, receta.fechaInicio) < 0) return false;
  if (receta.estado === 'inactivo') {
    return (
      receta.fechaReactivacion != null &&
      compararISO(fecha, receta.fechaReactivacion) >= 0
    );
  }
  return true;
}

/** Tabletas que corresponde tomar de una receta en una fecha concreta */
export function tabletasEnFecha(receta: Receta, fecha: ISO8601): number {
  const ds = diaSemana(fecha);
  let total = 0;
  for (const h of receta.horarios) {
    const aplica = h.diasSemana.length === 0 || h.diasSemana.includes(ds);
    if (aplica) total += h.tabletasPorToma;
  }
  return total;
}

/**
 * Procesa un día concreto (idempotente):
 * 1. Reactiva recetas pausadas cuya fecha de reactivación ya llegó.
 * 2. Registra el consumo de las recetas activas en esa fecha.
 */
export async function procesarDia(fecha: ISO8601): Promise<void> {
  // Reactivar recetas pausadas que ya deben estar activas
  const pausadas = await db.recetas
    .where('estado')
    .equals('inactivo')
    .filter(
      (r) =>
        r.fechaReactivacion != null &&
        compararISO(fecha, r.fechaReactivacion) >= 0,
    )
    .toArray();

  const ahora = new Date().toISOString();
  for (const r of pausadas) {
    await db.recetas.update(r.id, {
      estado: 'activo',
      fechaReactivacion: null,
      actualizadoEn: ahora,
    });
  }

  // Recetas activas en esta fecha (tras las reactivaciones)
  const activas = await db.recetas.where('estado').equals('activo').toArray();

  // Medicamentos con consumo manual ese día: no se regenera automático
  const manualesHoy = await db.consumoDiario
    .where('fecha')
    .equals(fecha)
    .filter((c) => c.origen === 'manual')
    .toArray();
  const medsManuales = new Set(manualesHoy.map((c) => c.medicamentoId));

  const nuevos: Array<Omit<ConsumoDiario, 'id'>> = [];
  for (const r of activas) {
    if (compararISO(fecha, r.fechaInicio) < 0) continue;
    if (medsManuales.has(r.medicamentoId)) continue;
    const tabletas = tabletasEnFecha(r, fecha);
    if (tabletas <= 0) continue;

    const existe = await db.consumoDiario
      .where({ fecha, recetaId: r.id })
      .first();
    if (existe) continue;

    nuevos.push({
      fecha,
      recetaId: r.id,
      medicamentoId: r.medicamentoId,
      tabletas,
      origen: 'auto',
    });
  }

  if (nuevos.length > 0) {
    await db.consumoDiario.bulkAdd(nuevos);
  }
}

/** Procesa desde el día siguiente al último procesado hasta `fechaHasta` */
export async function procesarHasta(fechaHasta: ISO8601): Promise<void> {
  const meta = await db.meta.get('estado');
  let cursor: ISO8601;

  if (meta?.ultimaFechaProcesada) {
    cursor = sumarDias(meta.ultimaFechaProcesada, 1);
  } else {
    // Primera vez: procesar solo el día actual.
    cursor = fechaHasta;
  }

  while (compararISO(cursor, fechaHasta) <= 0) {
    await procesarDia(cursor);
    cursor = sumarDias(cursor, 1);
  }

  await db.meta.put({ id: 'estado', ultimaFechaProcesada: fechaHasta });
}

/** Procesa hasta hoy (se ejecuta al abrir la app) */
export async function procesarHastaHoy(): Promise<void> {
  await procesarHasta(hoyISO());
}

/**
 * Regenera el consumo de UNA receta en un rango [desde, hasta] usando su
 * estado actual. Sirve para el backfill de fechaInicio:
 * - receta nueva con inicio en el pasado,
 * - ajuste de límites al editar la fecha de inicio.
 */
export async function regenerarRangoReceta(
  recetaId: number,
  desde: ISO8601,
  hasta: ISO8601,
): Promise<void> {
  if (compararISO(desde, hasta) > 0) return;

  await db.consumoDiario
    .where('recetaId')
    .equals(recetaId)
    .filter(
      (c) =>
        c.origen === 'auto' &&
        compararISO(c.fecha, desde) >= 0 &&
        compararISO(c.fecha, hasta) <= 0,
    )
    .delete();

  const receta = await db.recetas.get(recetaId);
  if (!receta) return;

  const hoy = hoyISO();
  const fin = compararISO(hasta, hoy) > 0 ? hoy : hasta;
  if (compararISO(desde, fin) > 0) return;

  // Días con consumo manual: no se regeneran
  const manuales = await db.consumoDiario
    .where('medicamentoId')
    .equals(receta.medicamentoId)
    .filter((c) => c.origen === 'manual')
    .toArray();
  const manualDates = new Set(manuales.map((c) => c.fecha));

  const nuevos: Array<Omit<ConsumoDiario, 'id'>> = [];
  let cursor = desde;
  while (compararISO(cursor, fin) <= 0) {
    if (!manualDates.has(cursor) && estaActivaEn(receta, cursor)) {
      const tabletas = tabletasEnFecha(receta, cursor);
      if (tabletas > 0) {
        nuevos.push({
          fecha: cursor,
          recetaId,
          medicamentoId: receta.medicamentoId,
          tabletas,
          origen: 'auto',
        });
      }
    }
    cursor = sumarDias(cursor, 1);
  }
  if (nuevos.length > 0) {
    await db.consumoDiario.bulkAdd(nuevos);
  }
}

/**
 * Recalcula el consumo de HOY borrando lo ya registrado y regenerándolo
 * con el estado actual de las recetas. Los días pasados no se tocan.
 */
export async function reprocesarHoy(): Promise<void> {
  const hoy = hoyISO();
  const ayer = sumarDias(hoy, -1);

  await db.consumoDiario
    .where('fecha')
    .equals(hoy)
    .filter((c) => c.origen === 'auto')
    .delete();
  await db.meta.put({ id: 'estado', ultimaFechaProcesada: ayer });
  await procesarHasta(hoy);
}

// ---- Cálculo de stock ----

export function calcularStock(
  medicamentos: Medicamento[],
  compras: Compra[],
  consumo: ConsumoDiario[],
  ajustes: AjusteStock[],
): Map<number, StockInfo> {
  const info = new Map<number, StockInfo>();

  for (const m of medicamentos) {
    info.set(m.id, {
      medicamentoId: m.id,
      comprado: 0,
      consumido: 0,
      ajustado: 0,
      teorico: 0,
      real: 0,
      ultimoConteo: null,
    });
  }

  for (const c of compras) {
    const s = info.get(c.medicamentoId);
    if (s) s.comprado += c.cantidadTabletas * (c.cantidadCajas || 1);
  }

  for (const c of consumo) {
    const s = info.get(c.medicamentoId);
    if (s) s.consumido += c.tabletas;
  }

  // Los ajustes se aplican en orden de fecha; el último conteo por medicamento
  // define el valor "real".
  const ordenados = [...ajustes].sort((a, b) =>
    a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.id - b.id),
  );
  for (const a of ordenados) {
    const s = info.get(a.medicamentoId);
    if (s) {
      s.ajustado += a.diferencia;
      s.ultimoConteo = a;
    }
  }

  for (const s of info.values()) {
    s.teorico = s.comprado - s.consumido + s.ajustado;
    s.real = s.ultimoConteo ? s.ultimoConteo.real : s.teorico;
  }

  return info;
}

/** Consumo del día actual por medicamento */
export function consumoEnFecha(
  consumo: ConsumoDiario[],
  fecha: ISO8601,
): Map<number, number> {
  const map = new Map<number, number>();
  for (const c of consumo) {
    if (c.fecha === fecha) {
      map.set(c.medicamentoId, (map.get(c.medicamentoId) ?? 0) + c.tabletas);
    }
  }
  return map;
}

// ---- Respaldo ----

export interface CopiaSeguridad {
  version: number;
  exportadoEn: string;
  datos: {
    pacientes: unknown[];
    medicamentos: unknown[];
    compras: unknown[];
    recetas: unknown[];
    consumo: unknown[];
    ajustes: unknown[];
    meta: unknown[];
    config: unknown[];
  };
}

export async function exportarDatos(): Promise<string> {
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
    db.meta.toArray(),
    db.config.toArray(),
  ]);

  const copia: CopiaSeguridad = {
    version: 1,
    exportadoEn: new Date().toISOString(),
    datos: {
      pacientes,
      medicamentos,
      compras,
      recetas,
      consumo,
      ajustes,
      meta,
      config,
    },
  };

  return JSON.stringify(copia, null, 2);
}

export async function importarDatos(json: string): Promise<void> {
  const copia = JSON.parse(json) as CopiaSeguridad;
  const d = copia.datos ?? (copia as unknown as CopiaSeguridad['datos']);

  await db.transaction(
    'rw',
    [
      db.pacientes,
      db.medicamentos,
      db.compras,
      db.recetas,
      db.consumoDiario,
      db.ajustesStock,
      db.meta,
      db.config,
    ],
    async () => {
      await db.pacientes.clear();
      await db.medicamentos.clear();
      await db.compras.clear();
      await db.recetas.clear();
      await db.consumoDiario.clear();
      await db.ajustesStock.clear();
      await db.meta.clear();
      await db.config.clear();

      if (d.pacientes.length)
        await db.pacientes.bulkAdd(d.pacientes as Paciente[]);
      if (d.medicamentos.length)
        await db.medicamentos.bulkAdd(d.medicamentos as Medicamento[]);
      if (d.compras.length) await db.compras.bulkAdd(d.compras as Compra[]);
      if (d.recetas.length) await db.recetas.bulkAdd(d.recetas as Receta[]);
      if (d.consumo.length)
        await db.consumoDiario.bulkAdd(d.consumo as ConsumoDiario[]);
      if (d.ajustes.length)
        await db.ajustesStock.bulkAdd(d.ajustes as AjusteStock[]);
      if (d.meta.length) await db.meta.bulkAdd(d.meta as MetaEstado[]);
      if (d.config.length)
        await db.config.bulkAdd(d.config as ConfigGlobal[]);
    },
  );
}
