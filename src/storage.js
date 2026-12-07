/**
 * Camada de armazenamento do caderno.
 * Hoje grava no localStorage; depois basta trocar o adapter por uma API.
 *
 * Formato versionado:
 * { v: number, updatedAt: ISO-8601, data: { secs, tasks, fixed, fixdone, tags } }
 */

export const SCHEMA = 3;
export const KEY = 'caderno:v2';
export const LEGACY_KEY = 'caderno:v1';

/** Adapter padrão: localStorage. Substitua por fetch/API sem mudar o app. */
export const localAdapter = {
  ler(chave) {
    try {
      return localStorage.getItem(chave);
    } catch (e) {
      return null;
    }
  },
  gravar(chave, texto) {
    try {
      localStorage.setItem(chave, texto);
      return true;
    } catch (e) {
      return false;
    }
  },
  apagar(chave) {
    try {
      localStorage.removeItem(chave);
    } catch (e) {}
  },
};

let adapter = localAdapter;

export function usarAdapter(novo) {
  if (novo && typeof novo.ler === 'function' && typeof novo.gravar === 'function') {
    adapter = novo;
  }
}

export function envelope(data, updatedAt) {
  return {
    v: SCHEMA,
    updatedAt: updatedAt || new Date().toISOString(),
    data: data || { secs: [], tasks: [], fixed: [], fixdone: {}, tags: [] },
  };
}

/** Aceita envelope novo, objeto antigo (só data) ou null. */
export function desembrulhar(bruto) {
  if (!bruto) return null;
  let obj = bruto;
  if (typeof bruto === 'string') {
    try {
      obj = JSON.parse(bruto);
    } catch (e) {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  if (obj.data && Array.isArray(obj.data.secs)) {
    return {
      v: obj.v || SCHEMA,
      updatedAt: obj.updatedAt || null,
      data: obj.data,
    };
  }
  if (Array.isArray(obj.secs)) {
    return { v: 1, updatedAt: null, data: obj };
  }
  return null;
}

export function carregar() {
  const cru = adapter.ler(KEY);
  let env = desembrulhar(cru);
  if (!env) {
    const old = adapter.ler(LEGACY_KEY);
    if (old) {
      try {
        const tasks = JSON.parse(old);
        if (Array.isArray(tasks)) {
          const id = 'migrado';
          env = envelope({
            secs: [{ id, name: 'Geral', c: '#7a3fb0' }],
            tasks: tasks.map((k) => ({ ...k, sec: id })),
            fixed: [],
            fixdone: {},
            tags: [],
          });
        }
      } catch (e) {}
    }
  }
  return env;
}

export function gravar(data) {
  const env = envelope(data);
  adapter.gravar(KEY, JSON.stringify(env));
  return env;
}

export function exportarJSON(data) {
  return JSON.stringify(envelope(data), null, 2);
}

export function importarJSON(texto) {
  const env = desembrulhar(texto);
  if (!env || !env.data || !Array.isArray(env.data.secs) || !env.data.secs.length) {
    throw new Error('Arquivo inválido: falta a estrutura do caderno.');
  }
  return env;
}

export function baixarArquivo(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo || 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
