// Tipos de dominio de la aplicación

/** Fecha en formato ISO local "YYYY-MM-DD" */
export type ISO8601 = string;

/** Día de la semana: 0 = domingo ... 6 = sábado (igual que Date.getDay()) */
export type DiaSemana = number;

export interface Paciente {
  id: number;
  nombre: string;
}

export interface Medicamento {
  id: number;
  nombre: string;
  miligramos: number;
  /** Unidad de medida, por defecto 'mg' */
  unidad: string;
}

/** Una caja/tarro de pastillas comprada */
export interface Compra {
  id: number;
  /** Identifica el "ticket" de compra; varios renglones comparten el mismo */
  ordenId: string;
  medicamentoId: number;
  /** Cantidad de tabletas que trae CADA caja */
  cantidadTabletas: number;
  /** Número de cajas compradas */
  cantidadCajas: number;
  laboratorio: string;
  /** Precio por caja, en dólares */
  precioUnitario: number;
  /** Precio total = precioUnitario × cantidadCajas, en dólares */
  precioTotal: number;
  farmacia: string;
  fechaCompra: ISO8601;
  creadoEn: string;
}

export interface Horario {
  id: string;
  /** Días de la semana en que aplica (0-6). Vacío = todos los días */
  diasSemana: DiaSemana[];
  /** Hora "HH:mm" (solo informativa, no afecta el cálculo) */
  hora: string;
  /** Tabletas que se toman en esa toma */
  tabletasPorToma: number;
}

export type EstadoReceta = 'activo' | 'inactivo';

export interface Receta {
  id: number;
  pacienteId: number;
  medicamentoId: number;
  observaciones: string;
  /** Desde cuándo se empezó a tomar (ISO local "YYYY-MM-DD") */
  fechaInicio: ISO8601;
  estado: EstadoReceta;
  /**
   * Cuando está 'inactivo' y tiene fecha, es una pausa temporal:
   * se reactivará automáticamente en esa fecha.
   * Cuando está 'inactivo' y es null, es suspensión indefinida.
   */
  fechaReactivacion: ISO8601 | null;
  /** Avisar cuando el stock del medicamento baje de este valor */
  umbralStockBajo: number;
  horarios: Horario[];
  creadoEn: string;
  actualizadoEn: string;
}

/** Consumo de tabletas por día y medicamento (auto o manual) */
export interface ConsumoDiario {
  id: number;
  fecha: ISO8601;
  /** Receta que lo originó, o null si fue agregado manualmente */
  recetaId: number | null;
  medicamentoId: number;
  tabletas: number;
  origen: 'auto' | 'manual';
}

/** Conteo real de inventario (reconciliación real vs. teórico) */
export interface AjusteStock {
  id: number;
  fecha: ISO8601;
  medicamentoId: number;
  /** Stock teórico esperado en el momento del conteo */
  esperado: number;
  /** Stock real contado a mano */
  real: number;
  /** real - esperado */
  diferencia: number;
  nota: string;
}

export interface MetaEstado {
  id: string; // siempre 'estado'
  ultimaFechaProcesada: ISO8601 | null;
}

/** Configuración global (una sola fila con id = 'global') */
export interface ConfigGlobal {
  id: string; // siempre 'global'
  /** Tasa BCV: cuántos bolívares equivale 1 dólar */
  tasaBcv: number;
}

// ---- Tipos derivados para la UI ----

export interface StockInfo {
  medicamentoId: number;
  comprado: number;
  consumido: number;
  ajustado: number;
  /** Stock teórico actual = comprado - consumido + ajustado */
  teorico: number;
  /** Último conteo real, o el teórico si nunca se contó */
  real: number;
  ultimoConteo: AjusteStock | null;
}

export interface AlertaStock {
  receta: Receta;
  medicamento: Medicamento;
  stockTeorico: number;
  umbral: number;
  agotado: boolean;
}
