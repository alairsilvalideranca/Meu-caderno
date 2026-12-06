import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL || '';
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/** Sem credenciais o app roda como sempre rodou: so no navegador do aparelho. */
export const ligado = Boolean(URL && ANON);

const sb = ligado
  ? createClient(URL, ANON, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

let usuario = null;
let aoMudar = () => {};
let aoChegar = () => {};
let canal = null;
let envioAgendado = null;
let ultimoEnviado = null;
let estado = ligado ? 'desligado' : 'local';

export const quem = () => usuario;
export const comoEsta = () => estado;

function marca(novo) {
  estado = novo;
  aoMudar();
}

export function observar({ mudouEstado, chegouDeFora }) {
  aoMudar = mudouEstado || (() => {});
  aoChegar = chegouDeFora || (() => {});
}

export async function entrar() {
  if (!sb) return;
  // Volta para a mesma pagina, sem o fragmento que o OAuth deixa na URL.
  const volta = window.location.origin + window.location.pathname;
  await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: volta, queryParams: { prompt: 'select_account' } },
  });
}

export async function sair() {
  if (!sb) return;
  await sb.auth.signOut();
}

async function baixar() {
  const { data, error } = await sb
    .from('cadernos')
    .select('data')
    .eq('user_id', usuario.id)
    .maybeSingle();
  if (error) throw error;
  return data ? data.data : null;
}

async function subir(S) {
  const corpo = JSON.stringify(S);
  ultimoEnviado = corpo;
  const { error } = await sb
    .from('cadernos')
    .upsert({ user_id: usuario.id, data: JSON.parse(corpo) }, { onConflict: 'user_id' });
  if (error) throw error;
}

function escutar() {
  if (canal) sb.removeChannel(canal);
  canal = sb
    .channel('caderno-' + usuario.id)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'cadernos', filter: `user_id=eq.${usuario.id}` },
      (msg) => {
        const vindo = msg.new && msg.new.data;
        if (!vindo) return;
        // Ignora o eco da propria gravacao.
        if (JSON.stringify(vindo) === ultimoEnviado) return;
        aoChegar(vindo);
      }
    )
    .subscribe();
}

/**
 * Grava o caderno no Supabase, no maximo uma vez por segundo, para uma rajada
 * de edicoes nao virar uma rajada de requisicoes.
 */
export function guardar(S) {
  if (!sb || !usuario) return;
  clearTimeout(envioAgendado);
  marca('gravando');
  envioAgendado = setTimeout(async () => {
    try {
      await subir(S);
      marca('guardado');
    } catch (e) {
      marca('erro');
    }
  }, 1000);
}

/**
 * Liga a sincronizacao. Devolve o caderno que deve valer a partir de agora:
 * o que estava na nuvem, ou null quando a conta ainda nao tem nada guardado e
 * o que esta no aparelho e que deve subir.
 */
export async function comecar(local) {
  if (!sb) return null;

  const { data } = await sb.auth.getSession();
  usuario = data.session ? data.session.user : null;

  sb.auth.onAuthStateChange((_evento, sessao) => {
    const antes = usuario && usuario.id;
    usuario = sessao ? sessao.user : null;
    if ((usuario && usuario.id) !== antes) window.location.reload();
  });

  if (!usuario) {
    marca('deslogado');
    return null;
  }

  marca('lendo');
  try {
    const remoto = await baixar();
    escutar();
    if (remoto && remoto.secs && remoto.secs.length) {
      marca('guardado');
      return remoto;
    }
    await subir(local);
    marca('guardado');
    return null;
  } catch (e) {
    marca('erro');
    return null;
  }
}
