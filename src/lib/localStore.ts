// MODO DEMO: guarda todo en localStorage del navegador (sin Firebase).
// Sirve para probar el flujo; los datos NO se comparten entre dispositivos.
import { generarCodigo } from './pool';
import { RegistroError, type Ganador, type Registro, type Store } from './types';

const K_REG = 'posada:registros';
const K_GAN = 'posada:ganadores';
const K_AUTH = 'posada:admin';
const K_CNT = 'posada:contador';
const K_FOT = 'posada:fotos';
const leerFotos = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(K_FOT) ?? '{}'); } catch { return {}; } };
const oyentesAuth = new Set<(a: boolean) => void>();
const avisarAuth = () => oyentesAuth.forEach((f) => f(localStorage.getItem(K_AUTH) === '1'));

function leer<T>(k: string): T[] {
  try { return JSON.parse(localStorage.getItem(k) ?? '[]'); } catch { return []; }
}
const escribir = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

function suscribir<T>(k: string, cb: (v: T[]) => void) {
  const emitir = () => cb(leer<T>(k));
  emitir();
  const id = setInterval(emitir, 1000); // refleja otras pestañas
  return () => clearInterval(id);
}

export function crearLocalStore(total = 500): Store {
  return {
    modo: 'demo',
    async buscarEmpleado(empleado) { return /^[A-Z0-9-]{1,20}$/.test(empleado) ? `Colaborador ${empleado}` : null; },
    async verBoleto(empleado) {
      const r = leer<Registro>(K_REG).find((x) => x.empleado === empleado);
      if (r) return { estado: 'ok', boleto: { nombre: r.nombre, numero: r.numero, codigo: r.codigo, transporte: r.transporte } };
      return /^[A-Z0-9-]{1,20}$/.test(empleado) ? { estado: 'sin-registro', nombre: `Colaborador ${empleado}` } : { estado: 'no-existe' };
    },
    async listarPadron() {
      return [
        { empleado: '1001', nombre: 'Ana López Ruiz' }, { empleado: '1002', nombre: 'Luis Pérez Soto' },
        { empleado: '1003', nombre: 'María Gómez Díaz' }, ...leer<Registro>(K_REG).map((r) => ({ empleado: r.empleado, nombre: r.nombre })),
      ];
    },
    suscribirFotos(cb) {
      const emitir = () => cb(leerFotos());
      emitir();
      const id = setInterval(emitir, 500);
      return () => clearInterval(id);
    },
    async marcarFoto(empleado, entregada) {
      const f = leerFotos();
      if (entregada) f[empleado] = Date.now(); else delete f[empleado];
      localStorage.setItem(K_FOT, JSON.stringify(f));
    },
    async registrar(input) {
      const regs = leer<Registro>(K_REG);
      if (regs.some((r) => r.empleado === input.empleado)) throw new RegistroError('duplicado');
      const n = Number(localStorage.getItem(K_CNT) ?? 0) + 1; // consecutivo: 1, 2, 3…
      localStorage.setItem(K_CNT, String(n));
      const r: Registro = { ...input, numero: n, codigo: generarCodigo(), creado: Date.now() };
      escribir(K_REG, [...regs, r]);
      return r;
    },
    suscribirRegistros: (cb) => suscribir<Registro>(K_REG, cb),
    suscribirGanadores: (cb) => suscribir<Ganador>(K_GAN, cb),
    totalNumeros: async () => total,
    async eliminarRegistro(r) {
      escribir(K_REG, leer<Registro>(K_REG).filter((x) => x.empleado !== r.empleado));
    },
    async marcarGanador(r) {
      const gs = leer<Ganador>(K_GAN).filter((g) => g.numero !== r.numero);
      escribir(K_GAN, [...gs, { numero: r.numero, nombre: r.nombre, empleado: r.empleado, codigo: r.codigo, fecha: Date.now() }]);
    },
    async login(_email, password) {
      if (password !== 'demo') throw new Error('En modo demo la contraseña es "demo".');
      localStorage.setItem(K_AUTH, '1'); avisarAuth();
    },
    async logout() { localStorage.removeItem(K_AUTH); avisarAuth(); },
    onAuth(cb) { cb(localStorage.getItem(K_AUTH) === '1'); oyentesAuth.add(cb); return () => { oyentesAuth.delete(cb); }; },
  };
}
