import Dexie, { type EntityTable, type Table } from 'dexie';
import type {
  Paciente,
  Medicamento,
  Compra,
  Receta,
  ConsumoDiario,
  AjusteStock,
  MetaEstado,
  ConfigGlobal,
} from '@/types';

export class PastillasDB extends Dexie {
  pacientes!: EntityTable<Paciente, 'id'>;
  medicamentos!: EntityTable<Medicamento, 'id'>;
  compras!: EntityTable<Compra, 'id'>;
  recetas!: EntityTable<Receta, 'id'>;
  consumoDiario!: EntityTable<ConsumoDiario, 'id'>;
  ajustesStock!: EntityTable<AjusteStock, 'id'>;
  meta!: Table<MetaEstado, string>;
  config!: Table<ConfigGlobal, string>;

  constructor() {
    super('pastillas');

    this.version(1).stores({
      pacientes: '++id, nombre',
      medicamentos: '++id, nombre, miligramos',
      compras: '++id, medicamentoId, fechaCompra',
      recetas: '++id, pacienteId, medicamentoId, estado',
      consumoDiario: '++id, fecha, recetaId, medicamentoId, [fecha+recetaId]',
      ajustesStock: '++id, fecha, medicamentoId',
      meta: 'id',
      config: 'id',
    });

    // Migración: precio (unitario) -> precioUnitario + precioTotal
    this.version(2)
      .stores({
        pacientes: '++id, nombre',
        medicamentos: '++id, nombre, miligramos',
        compras: '++id, medicamentoId, fechaCompra',
        recetas: '++id, pacienteId, medicamentoId, estado',
        consumoDiario: '++id, fecha, recetaId, medicamentoId, [fecha+recetaId]',
        ajustesStock: '++id, fecha, medicamentoId',
        meta: 'id',
        config: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('compras')
          .toCollection()
          .modify((c: CompraLegacy) => {
            const unitario = c.precioUnitario ?? c.precio ?? 0;
            c.precioUnitario = unitario;
            c.precioTotal = unitario * (c.cantidadCajas ?? 1);
          });
      });

    // Migración: fechaInicio en recetas (día en que se registraron)
    this.version(3)
      .stores({
        pacientes: '++id, nombre',
        medicamentos: '++id, nombre, miligramos',
        compras: '++id, medicamentoId, fechaCompra',
        recetas: '++id, pacienteId, medicamentoId, estado',
        consumoDiario: '++id, fecha, recetaId, medicamentoId, [fecha+recetaId]',
        ajustesStock: '++id, fecha, medicamentoId',
        meta: 'id',
        config: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('recetas')
          .toCollection()
          .modify((r: RecetaLegacy) => {
            if (!r.fechaInicio) {
              const d = new Date(r.creadoEn ?? Date.now());
              const y = d.getFullYear();
              const m = String(d.getMonth() + 1).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              r.fechaInicio = `${y}-${m}-${dd}`;
            }
          });
      });

    // Migración: consumo -> origen 'auto'
    this.version(4)
      .stores({
        pacientes: '++id, nombre',
        medicamentos: '++id, nombre, miligramos',
        compras: '++id, medicamentoId, fechaCompra',
        recetas: '++id, pacienteId, medicamentoId, estado',
        consumoDiario: '++id, fecha, recetaId, medicamentoId, [fecha+recetaId]',
        ajustesStock: '++id, fecha, medicamentoId',
        meta: 'id',
        config: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('consumoDiario')
          .toCollection()
          .modify((c: ConsumoLegacy) => {
            if (!c.origen) c.origen = 'auto';
          });
      });

    // Migración: compras -> ordenId (ticket)
    this.version(5)
      .stores({
        pacientes: '++id, nombre',
        medicamentos: '++id, nombre, miligramos',
        compras: '++id, medicamentoId, fechaCompra, ordenId',
        recetas: '++id, pacienteId, medicamentoId, estado',
        consumoDiario: '++id, fecha, recetaId, medicamentoId, [fecha+recetaId]',
        ajustesStock: '++id, fecha, medicamentoId',
        meta: 'id',
        config: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('compras')
          .toCollection()
          .modify((c: CompraLegacy) => {
            if (!c.ordenId) c.ordenId = `o-${c.id}`;
          });
      });
  }
}

/** Forma antigua del registro de compra (campo `precio`) para la migración */
interface CompraLegacy {
  precio?: number;
  cantidadCajas?: number;
  precioUnitario?: number;
  precioTotal?: number;
}

/** Receta antes de existir `fechaInicio` */
interface RecetaLegacy {
  creadoEn?: string;
  fechaInicio?: string;
}

/** Consumo antes de existir `origen` */
interface ConsumoLegacy {
  origen?: string;
}

/** Compra antes de existir `ordenId` */
interface CompraLegacy {
  id?: number;
  ordenId?: string;
}

export const db = new PastillasDB();
