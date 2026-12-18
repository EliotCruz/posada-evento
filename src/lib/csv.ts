import type { Colaborador, Registro } from './types';

function celda(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita inyección de fórmulas en Excel
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function registrosACsv(rs: Registro[]): string {
  const filas = [['Boleto', 'Codigo de verificacion', 'Nombre', 'No. empleado', 'Telefono', 'Transporte', 'Registrado']];
  for (const r of rs) {
    filas.push([
      String(r.numero), r.codigo, r.nombre, r.empleado, r.telefono,
      r.transporte ? 'Si' : 'No', new Date(r.creado).toLocaleString('es-MX'),
    ]);
  }
  return '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
}

const fecha = (ms: number) => new Date(ms).toLocaleString('es-MX');

/**
 * Un renglón por colaborador del padrón: sus datos de registro (si se registró) y el estado de la entrega de fotos.
 * `registros` va por número de empleado; `fotos` es número de empleado -> momento de entrega (epoch ms).
 */
export function fotosACsv(colaboradores: Colaborador[], registros: Map<string, Registro>, fotos: Record<string, number>): string {
  const filas = [['No. empleado', 'Nombre', 'Registrado', 'Boleto', 'Codigo de verificacion', 'Telefono', 'Transporte', 'Fecha de registro', 'Foto entregada', 'Fecha de entrega']];
  for (const c of colaboradores) {
    const r = registros.get(c.empleado);
    const f = fotos[c.empleado];
    filas.push([
      c.empleado, c.nombre,
      r ? 'Si' : 'No', r ? String(r.numero) : '', r?.codigo ?? '', r?.telefono ?? '', r ? (r.transporte ? 'Si' : 'No') : '', r ? fecha(r.creado) : '',
      f !== undefined ? 'Si' : 'No', f !== undefined ? fecha(f) : '',
    ]);
  }
  return '\ufeff' + filas.map((x) => x.map(celda).join(',')).join('\r\n');
}
