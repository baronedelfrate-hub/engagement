/**
 * Regime tributário de um CNPJ a partir da base pública da Receita (BrasilAPI / CNPJ.ws).
 * Dá para saber automaticamente: MEI, Simples Nacional (com datas de opção/exclusão) ou regime normal (não optante).
 * Lucro Real x Presumido não é público; a BrasilAPI às vezes traz a última forma de tributação declarada (ECF), que guardamos só como referência.
 */

export const REGIMES = {
  mei: { rotulo: 'MEI', classe: 'bg-sky-100 text-sky-800 dark:bg-sky-950/30 dark:text-sky-300' },
  simples: { rotulo: 'Simples Nacional', classe: 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300' },
  normal: { rotulo: 'Regime normal', classe: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300' },
  nao_identificado: { rotulo: 'Não identificado', classe: 'bg-muted text-muted-foreground' }
};

const dataOuNulo = (v) => {
  if (!v) return null;
  const s = String(v).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};

const simNao = (v) => {
  if (v === true || v === false) return v;
  if (typeof v === 'string') {
    if (/^s/i.test(v)) return true;
    if (/^n/i.test(v)) return false;
  }
  return null;
};

const classificar = ({ optante_simples, optante_mei, data_exclusao_simples, regime_declarado }) => {
  if (optante_mei === true) return 'mei';
  if (optante_simples === true) return 'simples';
  if (optante_simples === false) return 'normal';
  // Sem o campo do Simples: se a empresa já saiu do Simples ou declarou Lucro Real/Presumido, é regime normal
  if (data_exclusao_simples) return 'normal';
  if (regime_declarado && /LUCRO|ARBITRADO|IMUNE|ISENT/i.test(regime_declarado)) return 'normal';
  return 'nao_identificado';
};

const ultimaFormaDeclarada = (lista) => {
  if (!Array.isArray(lista) || lista.length === 0) return null;
  const ult = [...lista].filter((r) => r && r.forma_de_tributacao).sort((a, b) => Number(b.ano || 0) - Number(a.ano || 0))[0];
  return ult ? `${String(ult.forma_de_tributacao).toUpperCase()}${ult.ano ? ` (${ult.ano})` : ''}` : null;
};

export const regimeDaBrasilApi = (d = {}) => {
  const r = {
    optante_simples: simNao(d.opcao_pelo_simples),
    data_opcao_simples: dataOuNulo(d.data_opcao_pelo_simples),
    data_exclusao_simples: dataOuNulo(d.data_exclusao_do_simples),
    optante_mei: simNao(d.opcao_pelo_mei),
    regime_declarado: ultimaFormaDeclarada(d.regime_tributario)
  };
  return { ...r, regime_tributario: classificar(r), regime_consultado_em: new Date().toISOString() };
};

export const regimeDaCnpjWs = (d = {}) => {
  const s = d.simples || {};
  const r = {
    optante_simples: d.simples ? simNao(s.simples) ?? false : null,
    data_opcao_simples: dataOuNulo(s.data_opcao_simples),
    data_exclusao_simples: dataOuNulo(s.data_exclusao_simples),
    optante_mei: d.simples ? simNao(s.mei) ?? false : null,
    regime_declarado: null
  };
  return { ...r, regime_tributario: classificar(r), regime_consultado_em: new Date().toISOString() };
};

/** Campos da tabela fornecedores a partir do objeto `regime` devolvido pela consulta. */
export const camposRegime = (regime) => regime ? {
  regime_tributario: regime.regime_tributario,
  optante_simples: regime.optante_simples,
  data_opcao_simples: regime.data_opcao_simples,
  data_exclusao_simples: regime.data_exclusao_simples,
  optante_mei: regime.optante_mei,
  regime_declarado: regime.regime_declarado,
  regime_consultado_em: regime.regime_consultado_em
} : {};

export const formatarDataBR = (iso) => {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return d && m && a ? `${d}/${m}/${a}` : '';
};
