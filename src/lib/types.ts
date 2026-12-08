export interface Registro {
  empleado: string;      // ID del documento (número de empleado normalizado)
  nombre: string;
  telefono: string;      // 10 dígitos
  transporte: boolean;
  numero: number;        // número de sorteo
  codigo: string;        // código de verificación
  creado: number;        // epoch ms
}

export interface Ganador {
  numero: number;
  nombre: string;
  empleado: string;
  codigo: string;
  fecha: number;
}

/** Lo único que se muestra públicamente al consultar un boleto (sin teléfono). */
export interface Boleto {
  nombre: string;
  numero: number;
  codigo: string;
  transporte: boolean;
}

export type ConsultaBoleto =
  | { estado: 'ok'; boleto: Boleto }
  | { estado: 'sin-registro'; nombre: string }   // está en el padrón pero aún no se registra
  | { estado: 'no-existe' };                      // no está en el padrón

export interface Colaborador { empleado: string; nombre: string }

export type RegistroInput = Pick<Registro, 'nombre' | 'telefono' | 'empleado' | 'transporte'>;

export type CodigoError = 'duplicado' | 'invalido' | 'red';
export class RegistroError extends Error {
  constructor(public codigo: CodigoError, mensaje?: string) {
    super(mensaje ?? codigo);
  }
}

export type Unsub = () => void;

export interface Store {
  modo: 'demo' | 'firebase';
  /** Nombre del colaborador según el padrón, o null si el número no está en la lista. */
  buscarEmpleado(empleado: string): Promise<string | null>;
  /** Consulta pública del boleto por número de empleado. */
  verBoleto(empleado: string): Promise<ConsultaBoleto>;
  registrar(input: RegistroInput): Promise<Registro>;
  suscribirRegistros(cb: (r: Registro[]) => void): Unsub;
  suscribirGanadores(cb: (g: Ganador[]) => void): Unsub;
  totalNumeros(): Promise<number>;
  /** Padrón completo (solo admin). */
  listarPadron(): Promise<Colaborador[]>;
  /** Entrega de fotos: mapa número de empleado -> momento de entrega (epoch ms). */
  suscribirFotos(cb: (f: Record<string, number>) => void): Unsub;
  marcarFoto(empleado: string, entregada: boolean): Promise<void>;
  eliminarRegistro(r: Registro): Promise<void>;
  marcarGanador(r: Registro): Promise<void>;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  onAuth(cb: (admin: boolean) => void): Unsub;
}
