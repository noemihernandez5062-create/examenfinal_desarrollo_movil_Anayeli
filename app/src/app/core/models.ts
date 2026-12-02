export type Estado = 'CONFORME' | 'NO_CONFORME';
export type Severidad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export interface Usuario {
  id: number;
  email: string;
  nombreCompleto: string;
  telefono: string;
  cargo: string;
  zonaAsignada: string;
  /** Últimos 4 dígitos del carné, configurados en el backend. */
  carne: string;
}

export type PerfilEditable = Pick<Usuario, 'nombreCompleto' | 'telefono' | 'cargo' | 'zonaAsignada'>;

export interface NuevoInspector extends PerfilEditable {
  email: string;
  password: string;
}

export interface LoginRespuesta {
  token: string;
  usuario: Usuario;
}

export interface TipoInspeccion {
  id: number;
  nombre: string;
  descripcion: string;
}

export interface FotoRemota {
  id: number;
  url: string;
}

export interface Inspeccion {
  id: number;
  codigo: string;
  sitio: string;
  tipoId: number;
  tipoNombre: string;
  fecha: string;
  estado: Estado;
  severidad: Severidad | null;
  observaciones: string | null;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  creadoEn: string;
  fotos: FotoRemota[];
}

/** Foto capturada con la cámara, aún no enviada al backend. */
export interface FotoCapturada {
  webPath: string;
  formato: string;
}

export interface NuevaInspeccion {
  sitio: string;
  tipoId: number;
  fecha: string;
  estado: Estado;
  severidad: Severidad | null;
  observaciones: string;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  fotos: FotoCapturada[];
}

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  CONFORME: 'Conforme',
  NO_CONFORME: 'No conforme',
};

export const ETIQUETA_SEVERIDAD: Record<Severidad, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

export const COLOR_SEVERIDAD: Record<Severidad, string> = {
  BAJA: 'medium',
  MEDIA: 'warning',
  ALTA: 'tertiary',
  CRITICA: 'danger',
};

/** Fecha local de hoy en formato YYYY-MM-DD. */
export function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Mensaje legible a partir de un error HTTP del backend. */
export function mensajeDeError(err: unknown, porDefecto = 'Ocurrió un error inesperado'): string {
  const e = err as { status?: number; error?: { mensaje?: string; errores?: Record<string, string> } };
  if (e?.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión.';
  const detalle = e?.error?.errores ? Object.values(e.error.errores).join('. ') : '';
  return [e?.error?.mensaje, detalle].filter(Boolean).join(': ') || porDefecto;
}
