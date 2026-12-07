import { createClient } from '@supabase/supabase-js';

// Estes dois valores ficam no repositorio de proposito. Eles vao parar no
// navegador de quem abre o app de qualquer jeito, e quem protege as notas e o
// RLS do banco, que so deixa cada conta alcancar a propria linha. A chave
// service_role, essa sim secreta, nunca entra aqui.
const PADRAO_URL = 'https://xszjhhnuwcrwevsetjak.supabase.co';
const PADRAO_ANON = 'sb_publishable_XPtxv4zy7HatZOa6OzfIGg_67_qv_2Q';

const URL = import.meta.env.VITE_SUPABASE_URL || PADRAO_URL;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY || PADRAO_ANON;

// SINCRONIZA e falso no build de arquivo unico, e ai o bundler descarta todo o
// SDK do Supabase: aquele HTML continua sendo o app offline de sempre.
/* global SINCRONIZA */
export const ligado = SINCRONIZA && Boolean(URL && ANON);

const sb = ligado
  ? createClient(URL, ANON, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

let usuario = null;
let aoMudar = () => {};
let aoChegar = () => {};
let canal = null;
let envioAgendado = null;
let ultimoEnviado = null;
// "iniciando" evita mostrar o caderno (ou a tela de entrada) antes de saber
// se ja existe sessao neste aparelho.
let estado = ligado ? 'iniciando' : 'local';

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

/**
 * Quais formas de entrar o projeto aceita hoje. O botao do Google so aparece
 * depois que o provedor estiver configurado no Supabase, para nao oferecer um
 * caminho que termina em erro.
 */
export async function formas() {
  if (!sb) return { google: false, email: false };
  try {
    const r = await fetch(URL + '/auth/v1/settings', {
      headers: { apikey: ANON },
    });
    const j = await r.json();
    const e = j.external || {};
    return { google: Boolean(e.google), email: Boolean(e.email) };
  } catch (err) {
    return { google: false, email: true };
  }
}

export async function entrar() {
  if (!sb) return;
  // Volta para a mesma pagina, sem o fragmento que o OAuth deixa na URL.
  const volta = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: volta, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
}

/** Manda um codigo de seis digitos para o email. Cria a conta se ainda nao houver. */
export async function pedirCodigo(email) {
  if (!sb) return;
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function conferirCodigo(email, codigo) {
  if (!sb) return;
  const { error } = await sb.auth.verifyOtp({
    email,
    token: codigo,
    type: 'email',
  });
  if (error) throw error;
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
      {
        event: '*',
        schema: 'public',
        table: 'cadernos',
        filter: `user_id=eq.${usuario.id}`,
      },
      (msg) => {
        const vindo = msg.new && msg.new.data;
        if (!vindo) return;
        // Ignora o eco da propria gravacao.
        if (JSON.stringify(vindo) === ultimoEnviado) return;
        aoChegar(vindo);
      },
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
