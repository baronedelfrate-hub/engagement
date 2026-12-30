// Último saldo do extrato de uma conta (opcionalmente até uma data).
// Vários lançamentos do mesmo dia importados juntos têm a mesma data e o mesmo created_at,
// então "o último" não sai da ordenação. Pega todas as linhas do último dia e escolhe a que
// fecha a sequência: o saldo_posterior que não é o saldo_anterior de nenhuma outra linha do dia.
import { supabase } from '@/lib/customSupabaseClient';

const c = (v) => Math.round(Number(v) * 100);

export const ultimoSaldoExtrato = async (bancoId, ate = null) => {
  let q = supabase.from('extrato_bancario').select('data_transacao').eq('banco_id', bancoId).not('saldo_posterior', 'is', null);
  if (ate) q = q.lte('data_transacao', ate);
  const { data: d } = await q.order('data_transacao', { ascending: false }).limit(1);
  const dia = d?.[0]?.data_transacao;
  if (!dia) return null;
  const { data: rows } = await supabase.from('extrato_bancario').select('saldo_anterior, saldo_posterior, created_at')
    .eq('banco_id', bancoId).eq('data_transacao', dia).not('saldo_posterior', 'is', null).order('created_at', { ascending: false });
  if (!rows?.length) return null;
  if (rows.length === 1) return { saldo: Number(rows[0].saldo_posterior), data: dia };
  const anteriores = new Map();
  rows.forEach((r) => { if (r.saldo_anterior !== null && r.saldo_anterior !== undefined) { const k = c(r.saldo_anterior); anteriores.set(k, (anteriores.get(k) || 0) + 1); } });
  const fim = rows.find((r) => {
    const k = c(r.saldo_posterior);
    const n = anteriores.get(k) || 0;
    if (!n) return true;
    anteriores.set(k, n - 1);
    return false;
  });
  return { saldo: Number((fim || rows[0]).saldo_posterior), data: dia };
};
