import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Colaborador, Registro, Store } from '../../lib/types';
import { fotosACsv } from '../../lib/csv';

type Filtro = 'pendientes' | 'entregadas' | 'todos';
const MAX_FILAS = 100;
const plano = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Lista para palomear a quién ya se le entregaron sus fotos. Se sincroniza en vivo entre dispositivos. */
export default function Fotos({ store }: { store: Store }) {
  const [lista, setLista] = useState<Colaborador[] | null>(null);
  const [entregadas, setEntregadas] = useState<Record<string, number>>({});
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [error, setError] = useState('');

  useEffect(() => {
    store.listarPadron()
      .then((l) => setLista([...l].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))))
      .catch(() => setError('No se pudo cargar la lista de colaboradores. Revisa tu conexión y recarga.'));
    const a = store.suscribirFotos(setEntregadas);
    const b = store.suscribirRegistros(setRegistros);
    return () => { a(); b(); };
  }, [store]);

  const visibles = useMemo(() => {
    const palabras = plano(q).split(/\s+/).filter(Boolean);
    return (lista ?? []).filter((c) => {
      const ya = c.empleado in entregadas;
      if (filtro === 'pendientes' && ya) return false;
      if (filtro === 'entregadas' && !ya) return false;
      const texto = plano(`${c.nombre} ${c.empleado}`);
      return palabras.every((p) => texto.includes(p));
    });
  }, [lista, entregadas, q, filtro]);

  async function marcar(c: Colaborador, entregada: boolean) {
    if (!entregada && !confirm(`¿Quitar la palomita de ${c.nombre}?`)) return;
    setError('');
    try { await store.marcarFoto(c.empleado, entregada); }
    catch { setError(`No se pudo guardar el cambio de ${c.nombre}. Inténtalo de nuevo.`); }
  }

  /** Enter: si la búsqueda deja a una sola persona, la palomea y limpia el buscador. */
  function enter(e: Event) {
    e.preventDefault();
    if (q.trim() && visibles.length === 1 && !(visibles[0].empleado in entregadas)) {
      marcar(visibles[0], true);
      setQ('');
    }
  }

  function descargar() {
    const porEmpleado = new Map(registros.map((r) => [r.empleado, r]));
    const blob = new Blob([fotosACsv(lista ?? [], porEmpleado, entregadas)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `registros-y-fotos-posada-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const total = lista?.length ?? 0;
  const hechas = (lista ?? []).filter((c) => c.empleado in entregadas).length;
  const boton = (f: Filtro, t: string) => (
    <button type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}
      class={`rounded px-3 py-1.5 ${filtro === f ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-300'}`}>{t}</button>
  );

  return (
    <section class="space-y-3">
      <h1 class="text-xl font-bold">Entrega de fotos</h1>
      <p class="text-sm text-slate-600"><b>{hechas}</b> entregadas · <b>{total - hechas}</b> pendientes · {total} colaboradores</p>

      <form onSubmit={enter}>
        <input type="search" class="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-lg focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-300"
          placeholder="Buscar por nombre o número de empleado" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} autofocus />
      </form>

      <div class="flex flex-wrap gap-2">
        {boton('todos', 'Todos')}
        {boton('pendientes', 'Pendientes')}
        {boton('entregadas', 'Entregadas')}
        <button type="button" onClick={descargar} disabled={!lista}
          class="ml-auto rounded bg-slate-800 px-3 py-1.5 text-white disabled:opacity-50">⬇ Descargar CSV</button>
      </div>

      {error && <p role="alert" class="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!lista && !error && <p class="text-slate-500">Cargando lista…</p>}

      <ul class="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
        {visibles.slice(0, MAX_FILAS).map((c) => {
          const ya = c.empleado in entregadas;
          return (
            <li key={c.empleado}>
              <label class={`flex cursor-pointer items-center gap-3 px-4 py-3 ${ya ? 'bg-brand-50' : ''}`}>
                <input type="checkbox" class="h-6 w-6 shrink-0 accent-[#12b89e]" checked={ya}
                  onClick={(e) => { e.preventDefault(); marcar(c, !ya); }} />
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold">{c.nombre}</span>
                  <span class="block text-sm text-slate-500">
                    No. {c.empleado}{ya && ` · entregada ${new Date(entregadas[c.empleado]).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
        {lista && !visibles.length && <li class="px-4 py-6 text-center text-slate-500">Sin resultados.</li>}
      </ul>
      {visibles.length > MAX_FILAS && <p class="text-sm text-slate-500">Se muestran {MAX_FILAS} de {visibles.length}. Escribe en el buscador para encontrar a alguien.</p>}
    </section>
  );
}
