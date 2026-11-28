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
  }
}

/** Forma antigua del registro de compra (campo `precio`) para la migración */
interface CompraLegacy {
  precio?: number;
  cantidadCajas?: number;
  precioUnitario?: number;
  precioTotal?: number;
}

export const db = new PastillasDB();
