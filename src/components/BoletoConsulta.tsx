import { useState } from 'preact/hooks';
import { getStore } from '../lib/store';
import { normalizarEmpleado } from '../lib/validacion';
import type { ConsultaBoleto } from '../lib/types';
import { REGISTRO_ABIERTO } from '../lib/config';

export default function BoletoConsulta({ base }: { base: string }) {
  const b = base.replace(/\/$/, '');
  const [emp, setEmp] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [res, setRes] = useState<ConsultaBoleto | null>(null);
  const [error, setError] = useState('');

  async function buscar(e: Event) {
    e.preventDefault();
    const n = normalizarEmpleado(emp);
    setRes(null); setError('');
    if (!/^[A-Z0-9-]{3,20}$/.test(n)) { setError('Escribe tu número de empleado.'); return; }
    setBuscando(true);
    try { setRes(await (await getStore()).verBoleto(n)); }
    catch { setError('No pudimos consultar tu boleto. Revisa tu conexión e inténtalo de nuevo.'); }
    finally { setBuscando(false); }
  }

  const campo = 'mt-1 w-full rounded-lg border border-[#d9c49a] bg-white px-3 py-3 text-base focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-300';
  return (
    <section class="mx-auto w-full max-w-md p-5">
      <header class="text-center">
        <img src={`${b}/logos/borgwarner-negro.png`} alt="BorgWarner" width="1902" height="161" class="mx-auto mb-3 h-5 w-auto" />
        <h1 class="text-2xl font-bold">Ver mi boleto</h1>
        <p class="text-slate-600">Escribe tu número de empleado para ver tu boleto. Preséntalo en la entrada del evento.</p>
      </header>

      <form class="mt-4 space-y-3" onSubmit={buscar} noValidate>
        <label class="block">
          <span class="font-medium">Número de empleado</span>
          <input class={campo} inputMode="numeric" autocapitalize="characters" autocomplete="off" value={emp}
            onInput={(e) => { setEmp((e.target as HTMLInputElement).value); setRes(null); setError(''); }} />
        </label>
        <button disabled={buscando} class="w-full rounded-lg bg-brand-600 py-3 text-lg font-semibold text-brand-300 disabled:bg-slate-300 disabled:text-slate-600">
          {buscando ? 'Buscando…' : 'Ver boleto'}
        </button>
      </form>

      <div aria-live="polite" class="mt-4">
        {error && <p role="alert" class="rounded-lg border border-red-300 bg-red-50 px-3 py-2 font-medium text-red-800">⚠ {error}</p>}

        {res?.estado === 'no-existe' && (
          <p role="alert" class="rounded-lg border border-red-300 bg-red-50 px-3 py-2 font-medium text-red-800">
            ⚠ No encontramos tu número de empleado en la lista de invitados. Verifica que esté bien escrito o acércate con el organizador del evento.
          </p>
        )}

        {res?.estado === 'sin-registro' && (
          <div class="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900">
            <p class="font-semibold">{res.nombre}</p>
            {REGISTRO_ABIERTO ? (
              <>
                <p class="mt-1 text-sm">Aún no te has registrado, por eso todavía no tienes boleto.</p>
                <a href={`${b}/registro/`} class="mt-3 block rounded-lg bg-brand-600 py-2 text-center font-semibold text-brand-300">Registrarme ahora</a>
              </>
            ) : (
              <p class="mt-1 text-sm">No tienes un registro y el registro ya está cerrado. Acércate con el organizador del evento.</p>
            )}
          </div>
        )}

        {res?.estado === 'ok' && (
          <div class="overflow-hidden rounded-2xl bg-white text-center shadow-lg ring-1 ring-slate-200">
            <div class="bg-brand-600 px-6 py-3">
              <p class="text-sm font-semibold uppercase tracking-widest text-brand-300">Boleto de acceso</p>
            </div>
            <div class="p-6">
              <p class="text-lg font-semibold">{res.boleto.nombre}</p>
              <p class="mt-5 text-sm uppercase tracking-wide text-slate-500">Tu número de sorteo</p>
              <p class="mx-auto mt-1 inline-block rounded-xl bg-brand-600 px-8 py-2 text-7xl font-extrabold text-brand-300">{res.boleto.numero}</p>
              <p class="mt-5 text-sm uppercase tracking-wide text-slate-500">Código de verificación</p>
              <p class="font-mono text-3xl font-bold tracking-widest">{res.boleto.codigo}</p>
              <p class="mt-4 text-sm text-slate-600">Transporte: <b>{res.boleto.transporte ? 'Sí' : 'No'}</b></p>
              <p class="mt-4 text-sm font-semibold">Presenta este boleto en la entrada del evento.</p>
              <p class="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-600 ring-1 ring-brand-200">
                Tu número de sorteo y acceso es #{res.boleto.numero} y será usado para el registro y el sorteo.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
