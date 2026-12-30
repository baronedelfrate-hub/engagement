// Resultado pessoal em Excel: categorias e subcategorias mês a mês, com total e média mensal.
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { MESES } from '@/lib/dreGerencial';

export const linhasMesAMes = (r) => {
  // { tipo: 'secao'|'cat'|'sub'|'total'|'saldo', rotulo, valores[12], total }
  const out = [];
  const bloco = (titulo, lista, total, rotTotal, sinal = 1) => {
    if (!lista.some((l) => l.total !== 0 || l.valores.some((v) => v !== 0))) return;
    out.push({ tipo: 'secao', rotulo: titulo });
    lista.filter((l) => l.valores.some((v) => v !== 0)).forEach((l) => {
      out.push({ tipo: 'cat', rotulo: l.rotulo, valores: l.valores.map((v) => v * sinal), total: l.total * sinal });
      l.detalhes.filter((d) => d.valores.some((v) => v !== 0)).forEach((d) => out.push({ tipo: 'sub', rotulo: d.rotulo, valores: d.valores.map((v) => v * sinal), total: d.total * sinal }));
    });
    if (total) out.push({ tipo: 'total', rotulo: rotTotal, valores: total.valores.map((v) => v * sinal), total: total.total * sinal });
  };
  bloco('ENTRADAS', r.entradas, r.totalEntradas, 'TOTAL DE ENTRADAS');
  bloco('GASTOS', r.gastos, r.totalGastos, 'TOTAL DE GASTOS', -1);
  out.push({ tipo: 'saldo', rotulo: 'SALDO DO MÊS (entradas - gastos)', valores: r.saldo.valores, total: r.saldo.total });
  bloco('FORA DO SALDO (investimentos, transferências, fatura)', r.fora, r.totalFora, 'TOTAL FORA DO SALDO');
  if (r.pendente.valores.some((v) => v !== 0)) out.push({ tipo: 'cat', rotulo: r.pendente.rotulo, valores: r.pendente.valores, total: r.pendente.total });
  return out;
};

// meses com movimento até `ate` (inclusive), para a média mensal
export const mesesComMovimento = (r, ate = 11) => Math.max(1, Array.from({ length: ate + 1 }, (_, i) => i).filter((i) => r.totalEntradas.valores[i] !== 0 || r.totalGastos.valores[i] !== 0).length);

export const exportarResultadoPessoalExcel = async ({ r, ano, mes = 11, nome = '' }) => {
  const ate = mes;
  const n = mesesComMovimento(r, ate);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`Resultado ${ano}`, { views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }] });
  const nCols = ate + 1 + 3;
  ws.mergeCells(1, 1, 1, nCols); ws.getCell(1, 1).value = `Resultado Pessoal ${ano}${nome ? ` — ${nome}` : ''}`; ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
  ws.mergeCells(2, 1, 2, nCols); ws.getCell(2, 1).value = `Regime de caixa (extrato classificado). Gastos em positivo. Média mensal = acumulado ÷ ${n} ${n === 1 ? 'mês' : 'meses'} com movimento.`; ws.getCell(2, 1).font = { italic: true, size: 9, color: { argb: 'FF64748B' } };
  const head = ['Categoria / subcategoria', ...MESES.slice(0, ate + 1).map((m) => `${m}/${String(ano).slice(2)}`), 'Acumulado', `Média (${n} m)`, '% do total'];
  const h = ws.getRow(4); h.values = head;
  h.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
  h.height = 30;
  const linhas = linhasMesAMes(r);
  let totSecao = 0;
  linhas.forEach((l) => {
    if (l.tipo === 'secao') {
      const row = ws.addRow([l.rotulo]); row.font = { bold: true, color: { argb: 'FF1E3A8A' } };
      const idx = linhas.indexOf(l); const tot = linhas.slice(idx + 1).find((x) => x.tipo === 'total');
      totSecao = tot ? tot.valores.slice(0, ate + 1).reduce((s, v) => s + v, 0) : 0;
      return;
    }
    const vals = l.valores.slice(0, ate + 1);
    const acum = vals.reduce((s, v) => s + v, 0);
    const pct = (l.tipo === 'cat' || l.tipo === 'sub' || l.tipo === 'total') && totSecao ? acum / totSecao : null;
    const row = ws.addRow([l.tipo === 'sub' ? `      ${l.rotulo}` : l.rotulo, ...vals.map((v) => Math.round(v * 100) / 100), Math.round(acum * 100) / 100, Math.round((acum / n) * 100) / 100, pct]);
    for (let c = 2; c <= ate + 4; c++) row.getCell(c).numFmt = '#,##0.00;[Red]-#,##0.00;"–"';
    row.getCell(ate + 5).numFmt = '0.0%';
    if (l.tipo === 'cat') row.font = { bold: true };
    if (l.tipo === 'sub') row.font = { size: 9, color: { argb: 'FF475569' } };
    if (l.tipo === 'total' || l.tipo === 'saldo') { row.font = { bold: true }; row.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: l.tipo === 'saldo' ? 'FFDBEAFE' : 'FFF1F5F9' } }; }); }
  });
  ws.getColumn(1).width = 46;
  for (let c = 2; c <= ate + 4; c++) ws.getColumn(c).width = 12;
  ws.getColumn(ate + 5).width = 9;
  const buf = await wb.xlsx.writeBuffer();
  const arq = `resultado-pessoal_${(nome || 'pessoa').replace(/[^\w]+/g, '-').toLowerCase()}_${ano}.xlsx`;
  saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), arq);
  return arq;
};
