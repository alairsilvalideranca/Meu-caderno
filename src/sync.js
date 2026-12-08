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
    .select('data, updated_at')
    .eq('user_id', usuario.id)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

async function subir(S) {
  const corpo = JSON.stringify(S);
  ultimoEnviado = corpo;
  const { error } = await sb
    .from('cadernos')
    .upsert({ user_id: usuario.id, data: JSON.parse(corpo) }, { onConflict: 'user_id' });
  if (error) throw error;
}

/** Quantidade de conteúdo útil no caderno (notas + recorrentes). */
export function peso(dados) {
  if (!dados || typeof dados !== 'object') return 0;
  const tasks = Array.isArray(dados.tasks) ? dados.tasks.length : 0;
  const fixed = Array.isArray(dados.fixed) ? dados.fixed.length : 0;
  const tags = Array.isArray(dados.tags) ? dados.tags.length : 0;
  return tasks + fixed + tags;
}

function dadosDe(remoto) {
  if (!remoto) return null;
  if (remoto.data && typeof remoto.data === 'object') return remoto.data;
  if (Array.isArray(remoto.secs)) return remoto;
  return null;
}

let pollTimer = null;
let ultimoRemoto = null;

function receberDeFora(vindo) {
  if (!vindo) return;
  const corpo = JSON.stringify(vindo);
  // Ignora o eco da propria gravacao.
  if (corpo === ultimoEnviado) return;
  if (ultimoRemoto && corpo === ultimoRemoto) return;
  if (peso(vindo) === 0 && peso(pendente) > 0) return;
  // Se ainda ha envio pendente local mais novo, nao sobrescreve.
  if (pendente && peso(pendente) >= peso(vindo)) return;
  ultimoRemoto = corpo;
  aoChegar(vindo);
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
        receberDeFora(msg.new && msg.new.data);
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') marca(estado === 'erro' ? 'erro' : 'guardado');
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        // O poll abaixo cobre falha de realtime.
      }
    });

  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (!usuario || document.hidden) return;
    puxarSilencioso().catch(() => {});
  }, 4000);
}

async function puxarSilencioso() {
  if (!sb || !usuario) return;
  const linha = await baixar();
  const remoto = dadosDe(linha);
  if (remoto) receberDeFora(remoto);
}

/** Puxa a versao da nuvem agora (ao voltar para o app, por exemplo). */
export async function puxarAgora() {
  return puxarSilencioso();
}

let pendente = null;

/**
 * Grava o caderno no Supabase com debounce curto, para o outro aparelho
 * ver a mudanca quase na hora.
 */
export function guardar(S) {
  if (!sb || !usuario) return;
  pendente = S;
  clearTimeout(envioAgendado);
  marca('gravando');
  envioAgendado = setTimeout(() => {
    flush().catch(() => {});
  }, 350);
}

/** Envia imediatamente o que estiver pendente (troca de aba, fechar, login). */
export async function flush() {
  if (!sb || !usuario || !pendente) return;
  clearTimeout(envioAgendado);
  envioAgendado = null;
  const S = pendente;
  pendente = null;
  marca('gravando');
  try {
    await subir(S);
    marca('guardado');
  } catch (e) {
    pendente = S;
    marca('erro');
    throw e;
  }
}

/**
 * Liga a sincronizacao. Devolve o caderno que deve valer a partir de agora:
 * o da nuvem, ou null quando o aparelho deve manter o local (e subir).
 */
export async function comecar(local, meta = {}) {
  if (!sb) return null;

  const { data } = await sb.auth.getSession();
  usuario = data.session ? data.session.user : null;

  sb.auth.onAuthStateChange((_evento, sessao) => {
    const antes = usuario && usuario.id;
    usuario = sessao ? sessao.user : null;
    if ((usuario && usuario.id) !== antes) {
      flush().finally(() => window.location.reload());
    }
  });

  if (!usuario) {
    marca('deslogado');
    return null;
  }

  marca('lendo');
  try {
    const linha = await baixar();
    const remoto = dadosDe(linha);
    escutar();

    const pLocal = peso(local);
    const pRemoto = peso(remoto);
    const updatedAtLocal = meta.updatedAt || null;

    // Nuvem vazia / sem secoes: sobe o que esta no aparelho.
    if (!remoto || !Array.isArray(remoto.secs) || !remoto.secs.length) {
      await subir(local || { secs: [], tasks: [], fixed: [], fixdone: {}, tags: [] });
      marca('guardado');
      return null;
    }

    // Nuvem sem notas, mas o aparelho tem: nao apaga o local — sobe o local.
    if (pRemoto === 0 && pLocal > 0) {
      await subir(local);
      marca('guardado');
      return null;
    }

    // Os dois tem conteudo: fica o mais novo pela updated_at, senao o remoto.
    if (pLocal > 0 && pRemoto > 0 && updatedAtLocal && linha && linha.updated_at) {
      const tLocal = Date.parse(updatedAtLocal);
      const tRemoto = Date.parse(linha.updated_at);
      if (!Number.isNaN(tLocal) && !Number.isNaN(tRemoto) && tLocal > tRemoto) {
        await subir(local);
        marca('guardado');
        return null;
      }
    }

    marca('guardado');
    return remoto;
  } catch (e) {
    marca('erro');
    return null;
  }
}
