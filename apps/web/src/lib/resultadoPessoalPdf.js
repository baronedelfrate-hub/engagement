// Resultado pessoal do mês em PDF (A4): resumo, gráficos, gastos por categoria e saldo no banco com o uso do limite.
import { MESES } from '@/lib/dreGerencial';
import { finalizarPdf } from '@/lib/pdfSaida';
import { barrasVerticais, barrasHorizontais, topComDemais } from '@/lib/relatorioMensalPdf';
import { textoLimite } from '@/lib/extratoConciliado';
import { linhasMesAMes } from '@/lib/resultadoPessoalExcel';

const num = (v) => Number(v) || 0;
const fmt = (v) => { const n = num(v); const s = Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return n < 0 ? `(${s})` : s; };
const AZUL = [30, 58, 138]; const CINZA = [241, 245, 249]; const AMBAR = [254, 243, 199];
const VERDE = [34, 197, 94]; const VERMELHO = [239, 68, 68]; const AZUL_CLARO = [59, 130, 246]; const LARANJA = [249, 115, 22];

export const gastosDoMes = (r, mes) => r.gastos.map((l) => ({ nome: l.rotulo, total: -l.valores[mes] })).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

// dados: { empresa, ano, mes, r (montarResultadoPessoal), bancos [{nome,conta,saldo,limite}] }
export const gerarResultadoPessoalPdf = async (dados, opcoes = {}) => {
  const jspdfMod = await import('jspdf');
  const jsPDF = jspdfMod.jsPDF || jspdfMod.default?.jsPDF || jspdfMod.default;
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default?.default || autoTableMod.default || autoTableMod.autoTable;
  const { empresa, ano, mes, r, bancos = [], porCentro = null } = dados;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const largura = doc.internal.pageSize.getWidth();
  const margem = 14;
  const tituloMes = `${MESES[mes]}/${ano}`;
  const nome = empresa?.nome_fantasia || empresa?.razao_social || '';

  doc.setFillColor(...AZUL); doc.rect(0, 0, largura, 28, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text('Resultado Pessoal', margem, 12);
  doc.setFontSize(10); doc.setFont('helvetica', 'normal');
  doc.text(`${nome}${empresa?.cnpj ? `  ·  CPF ${empresa.cnpj}` : ''}`, margem, 19);
  doc.text(`Competência: ${tituloMes}  ·  Regime de caixa (extrato bancário classificado)`, margem, 24);
  doc.setTextColor(30, 30, 30);
  let y = 36;

  let nSecao = 0;
  const secao = (t) => { nSecao += 1; t = `${nSecao}. ${t}`; if (y > 255) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...AZUL); doc.text(t, margem, y); doc.setTextColor(30, 30, 30); y += 3; };
  const proximoY = () => { y = doc.lastAutoTable.finalY + 9; };
  const garantir = (h) => { if (y + h > 275) { doc.addPage(); y = 18; } };
  const tituloGrafico = (t) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(60, 60, 60); doc.text(t, margem, y); doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30); };
  const base = { styles: { fontSize: 8.5, cellPadding: 1.8 }, headStyles: { fillColor: AZUL, textColor: 255 }, margin: { left: margem, right: margem } };

  if (r.pendente.total !== 0) {
    const aviso = `Atenção: há lançamentos ainda sem classificação no ano (R$ ${fmt(Math.abs(r.pendente.total))}). Eles não entram nas entradas nem nos gastos até serem classificados.`;
    doc.setFontSize(8.5);
    const ls = doc.splitTextToSize(aviso, largura - margem * 2 - 6);
    const h = ls.length * 4 + 5;
    doc.setFillColor(...AMBAR); doc.rect(margem, y - 2, largura - margem * 2, h, 'F');
    doc.setTextColor(146, 64, 14); doc.text(ls, margem + 3, y + 2.5); doc.setTextColor(30, 30, 30);
    y += h + 6;
  }

  const acum = (o) => o.valores.slice(0, mes + 1).reduce((s, v) => s + v, 0);
  // média mensal: divide pelos meses do ano que tiveram movimento até o mês do relatório
  // (quem começou a usar o sistema no meio do ano não tem a média puxada para baixo pelos meses vazios)
  const mesesComMov = Array.from({ length: mes + 1 }, (_, i) => i).filter((i) => r.totalEntradas.valores[i] !== 0 || r.totalGastos.valores[i] !== 0);
  const nMeses = Math.max(1, mesesComMov.length);
  const media = (v) => v / nMeses;
  const rotMedia = `Média mensal (${nMeses} ${nMeses === 1 ? 'mês' : 'meses'})`;
  const linha3 = (rot, vMes, vAcum) => [rot, fmt(vMes), fmt(vAcum), fmt(media(vAcum))];
  const dir = { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } };
  secao('Resumo do mês');
  autoTable(doc, {
    ...base, startY: y,
    head: [['Indicador', tituloMes, `Acumulado ${ano}`, rotMedia]],
    body: [
      linha3('Entradas', r.totalEntradas.valores[mes], acum(r.totalEntradas)),
      linha3('Gastos', -r.totalGastos.valores[mes], -acum(r.totalGastos)),
      linha3('Saldo do mês (entradas - gastos)', r.saldo.valores[mes], acum(r.saldo)),
      linha3('Fora do saldo (investimentos, transferências, fatura)', r.totalFora.valores[mes], acum(r.totalFora)),
      linha3('Movimentação líquida do caixa', r.caixa.valores[mes], acum(r.caixa))
    ],
    columnStyles: dir,
    didParseCell: (d) => { if (d.section === 'body' && d.row.index === 2) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = CINZA; } }
  });
  proximoY();

  if (bancos.length) {
    secao('Saldo no banco e limite');
    autoTable(doc, {
      ...base, startY: y,
      head: [['Conta', `Saldo em fim de ${tituloMes}`, 'Situação do limite']],
      body: bancos.map((b) => [`${b.nome}${b.conta ? ` · cc ${b.conta}` : ''}`, fmt(b.saldo), [b.saldo < 0 && b.limite > 0 ? `Limite em uso: ${textoLimite(b.saldo, b.limite).replace(/^usando /, '')}` : (textoLimite(b.saldo, b.limite) || (b.limite > 0 ? `Limite ${fmt(b.limite)} · disponível ${fmt(b.saldo + b.limite)}` : 'Saldo disponível')), b.semMovimento ? `Sem movimento no mês${b.origem === 'cadastro' ? ' (saldo cadastrado)' : ''}` : ''].filter(Boolean).join(' · ')]),
      columnStyles: { 1: { halign: 'right' } }
    });
    proximoY();
  }

  const ateMes = Array.from({ length: mes + 1 }, (_, i) => i);
  garantir(80);
  tituloGrafico(`Entradas x gastos — ${MESES[0]} a ${MESES[mes]}/${ano}`);
  y += 12;
  y += 6;
  y += barrasVerticais(doc, {
    valoresNasBarras: true,
    x: margem, y, w: largura - margem * 2, h: 50, rotulos: ateMes.map((i) => MESES[i]),
    series: [
      { nome: 'Entradas', cor: VERDE, valores: ateMes.map((i) => r.totalEntradas.valores[i]) },
      { nome: 'Gastos', cor: VERMELHO, valores: ateMes.map((i) => -r.totalGastos.valores[i]) },
      { nome: 'Saldo do mês', cor: AZUL_CLARO, valores: ateMes.map((i) => r.saldo.valores[i]) }
    ]
  }) + 4;

  // mês a mês: entradas, gastos, saldo do mês e saldo acumulado no ano
  garantir(20 + (mes + 1) * 5.5);
  secao(`Mês a mês — ${MESES[0]} a ${MESES[mes]}/${ano}`);
  let corrida = 0;
  const linhasMes = ateMes.map((i) => { corrida += r.saldo.valores[i]; return [`${MESES[i]}/${ano}`, fmt(r.totalEntradas.valores[i]), fmt(-r.totalGastos.valores[i]), fmt(r.saldo.valores[i]), fmt(corrida)]; });
  autoTable(doc, {
    ...base, startY: y,
    head: [['Mês', 'Entradas', 'Gastos', 'Saldo do mês', 'Saldo acumulado']],
    body: [...linhasMes,
      ['TOTAL', fmt(acum(r.totalEntradas)), fmt(-acum(r.totalGastos)), fmt(acum(r.saldo)), ''],
      [rotMedia.toUpperCase(), fmt(media(acum(r.totalEntradas))), fmt(media(-acum(r.totalGastos))), fmt(media(acum(r.saldo))), '']],
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    didParseCell: (d) => {
      if (d.section !== 'body') return;
      if (d.row.index >= linhasMes.length) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = CINZA; }
      else if (d.row.index === mes) d.cell.styles.fontStyle = 'bold';
      if ((d.column.index === 3 || d.column.index === 4) && String(d.cell.raw).startsWith('(')) d.cell.styles.textColor = [185, 28, 28];
    }
  });
  proximoY();

  const gastos = gastosDoMes(r, mes);
  garantir(30 + Math.min(gastos.length, 9) * 6.2);
  secao(`Para onde foi o dinheiro — ${tituloMes}`);
  y += 2;
  if (gastos.length) {
    y += barrasHorizontais(doc, { x: margem, y, w: largura - margem * 2, itens: topComDemais(gastos, 8).map((c) => ({ nome: c.nome, valor: c.total, resto: c.nome.startsWith('Demais') })), cor: LARANJA, corDestaque: LARANJA }) + 4;
  }
  const totalG = gastos.reduce((s, c) => s + c.total, 0);
  // todas as categorias com gasto no ano, mesmo as sem gasto no mês, com acumulado e média
  const gastosAno = r.gastos.map((l) => ({ nome: l.rotulo, mes: -l.valores[mes], acum: -l.valores.slice(0, mes + 1).reduce((s, v) => s + v, 0) }))
    .filter((c) => c.mes !== 0 || c.acum !== 0).sort((a, b) => b.mes - a.mes || b.acum - a.acum);
  const totalAcumG = gastosAno.reduce((s, c) => s + c.acum, 0);
  const pct = (v, t) => (t ? `${((v / t) * 100).toFixed(1).replace('.', ',')}%` : '');
  autoTable(doc, {
    ...base, startY: y,
    head: [['Categoria', tituloMes, '% do mês', `Acumulado ${ano}`, rotMedia]],
    body: gastosAno.length ? [...gastosAno.map((c) => [c.nome, fmt(c.mes), pct(c.mes, totalG), fmt(c.acum), fmt(media(c.acum))]), ['TOTAL', fmt(totalG), '', fmt(totalAcumG), fmt(media(totalAcumG))]] : [[{ content: 'Nenhum gasto no ano.', colSpan: 5 }]],
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    didParseCell: (d) => { if (d.section === 'body' && d.row.raw?.[0] === 'TOTAL') d.cell.styles.fontStyle = 'bold'; }
  });
  proximoY();

  if (porCentro && porCentro.linhas.length && porCentro.colunas.some((c) => c.chave !== 'SEM')) {
    garantir(30);
    secao(`Gastos por centro de custo — ${tituloMes}`);
    const nc = porCentro.colunas.length;
    autoTable(doc, {
      ...base, startY: y,
      head: [['Categoria', ...porCentro.colunas.map((c) => c.nome), 'Total']],
      body: [...porCentro.linhas.map((l) => [l.rotulo, ...porCentro.colunas.map((c) => fmt(l.porCentro[c.chave] || 0)), fmt(l.total)]), ['TOTAL', ...porCentro.colunas.map((c) => fmt(porCentro.totais[c.chave])), fmt(porCentro.total)]],
      columnStyles: Object.fromEntries(Array.from({ length: nc + 1 }, (_, i) => [i + 1, { halign: 'right' }])),
      styles: { fontSize: nc > 3 ? 7.5 : 8.5, cellPadding: 1.6 },
      didParseCell: (d) => { if (d.section === 'body' && d.row.raw?.[0] === 'TOTAL') { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = CINZA; } }
    });
    proximoY();
  }

  // entradas por categoria e subcategoria (de onde veio o dinheiro), com acumulado e média
  const ac = (vals) => vals.slice(0, mes + 1).reduce((s, v) => s + v, 0);
  const entradas = r.entradas.filter((l) => l.valores[mes] !== 0 || ac(l.valores) !== 0).sort((a, b) => b.valores[mes] - a.valores[mes] || ac(b.valores) - ac(a.valores));
  if (entradas.length) {
    garantir(30);
    secao(`De onde veio o dinheiro — ${tituloMes}`);
    const corpo = [];
    entradas.forEach((l) => {
      corpo.push({ cat: true, cells: [l.rotulo, fmt(l.valores[mes]), fmt(ac(l.valores)), fmt(media(ac(l.valores)))] });
      l.detalhes.filter((d) => d.valores[mes] !== 0 || ac(d.valores) !== 0).sort((a, b) => b.valores[mes] - a.valores[mes] || ac(b.valores) - ac(a.valores))
        .forEach((d) => corpo.push({ cat: false, cells: [`   ${d.rotulo}`, fmt(d.valores[mes]), fmt(ac(d.valores)), fmt(media(ac(d.valores)))] }));
    });
    const tMes = entradas.reduce((s, l) => s + l.valores[mes], 0); const tAc = entradas.reduce((s, l) => s + ac(l.valores), 0);
    corpo.push({ total: true, cells: ['TOTAL', fmt(tMes), fmt(tAc), fmt(media(tAc))] });
    autoTable(doc, {
      ...base, startY: y, head: [['Categoria', tituloMes, `Acumulado ${ano}`, rotMedia]], body: corpo.map((c) => c.cells), columnStyles: dir,
      didParseCell: (d) => { if (d.section !== 'body') return; const c = corpo[d.row.index]; if (c.total) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = CINZA; } else if (c.cat) d.cell.styles.fontStyle = 'bold'; else d.cell.styles.textColor = [90, 90, 90]; }
    });
    proximoY();
  }

  const total = doc.getNumberOfPages();
  const emitido = new Date().toLocaleDateString('pt-BR');
  for (let i = 1; i <= total; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120);
    const pw = doc.internal.pageSize.getWidth(); const ph = doc.internal.pageSize.getHeight();
    doc.text(`Emitido em ${emitido} · Engagement Soluções`, margem, ph - 7);
    doc.text(`Página ${i} de ${total}`, pw - margem, ph - 7, { align: 'right' });
  }
  const arq = `resultado-pessoal_${(nome || 'pessoa').replace(/[^\w]+/g, '-').toLowerCase()}_${ano}-${String(mes + 1).padStart(2, '0')}.pdf`;
  return finalizarPdf(doc, arq, opcoes);
};

// Relatório analítico (paisagem): categorias e subcategorias mês a mês, com acumulado e média mensal.
export const gerarResultadoPessoalAnaliticoPdf = async (dados, opcoes = {}) => {
  const jspdfMod = await import('jspdf');
  const jsPDF = jspdfMod.jsPDF || jspdfMod.default?.jsPDF || jspdfMod.default;
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default?.default || autoTableMod.default || autoTableMod.autoTable;
  const { empresa, ano, mes, r } = dados;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const lw = doc.internal.pageSize.getWidth();
  const lh = doc.internal.pageSize.getHeight();
  const margem = 12;
  const nome = empresa?.nome_fantasia || empresa?.razao_social || '';
  const ateMes = Array.from({ length: mes + 1 }, (_, i) => i);
  const nMeses = Math.max(1, ateMes.filter((i) => r.totalEntradas.valores[i] !== 0 || r.totalGastos.valores[i] !== 0).length);

  doc.setFillColor(...AZUL); doc.rect(0, 0, lw, 24, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text('Resultado Pessoal — Analítico', margem, 11);
  doc.setFontSize(9.5); doc.setFont('helvetica', 'normal');
  doc.text(`${nome}${empresa?.cnpj ? `  ·  CPF ${empresa.cnpj}` : ''}  ·  ${MESES[0]} a ${MESES[mes]}/${ano}  ·  Regime de caixa (extrato bancário classificado)`, margem, 18);
  doc.setFontSize(7.5); doc.setTextColor(100, 116, 139);
  doc.text(`Categorias e subcategorias mês a mês. Gastos em positivo. Média mensal = acumulado ÷ ${nMeses} ${nMeses === 1 ? 'mês' : 'meses'} com movimento.`, margem, 30);
  doc.setTextColor(30, 30, 30);

  const linhasA = linhasMesAMes(r);
  const f = (v) => (Math.abs(v) < 0.005 ? '–' : fmt(v));
  const corpoA = linhasA.map((l) => {
    if (l.tipo === 'secao') return [{ content: l.rotulo, colSpan: mes + 4, styles: { fontStyle: 'bold', textColor: AZUL, fillColor: [255, 255, 255] } }];
    const vals = l.valores.slice(0, mes + 1); const ac = vals.reduce((t, v) => t + v, 0);
    return [l.tipo === 'sub' ? `   ${l.rotulo}` : l.rotulo, ...vals.map(f), f(ac), f(ac / nMeses)];
  });
  const larg1 = 60; const larg = (lw - margem * 2 - larg1) / (mes + 3);
  autoTable(doc, {
    startY: 33, margin: { left: margem, right: margem, top: 14, bottom: 14 },
    head: [['Categoria / subcategoria', ...ateMes.map((i) => MESES[i]), 'Acumulado', 'Média']],
    body: corpoA,
    styles: { fontSize: mes > 8 ? 6.4 : 7.2, cellPadding: 1.05, overflow: 'ellipsize' },
    headStyles: { fillColor: AZUL, textColor: 255, halign: 'center' },
    columnStyles: Object.fromEntries([[0, { cellWidth: larg1 }], ...Array.from({ length: mes + 3 }, (_, i) => [i + 1, { halign: 'right', cellWidth: larg }])]),
    didParseCell: (d) => {
      if (d.section !== 'body') return;
      const l = linhasA[d.row.index]; if (!l || l.tipo === 'secao') return;
      if (l.tipo === 'cat') d.cell.styles.fontStyle = 'bold';
      if (l.tipo === 'sub') d.cell.styles.textColor = [90, 90, 90];
      if (d.column.index > mes + 1) d.cell.styles.fillColor = [248, 250, 252];
      if (l.tipo === 'total' || l.tipo === 'saldo') { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = l.tipo === 'saldo' ? [219, 234, 254] : CINZA; }
      if (String(d.cell.raw).startsWith('(')) d.cell.styles.textColor = [185, 28, 28];
    }
  });

  const total = doc.getNumberOfPages();
  const emitido = new Date().toLocaleDateString('pt-BR');
  for (let i = 1; i <= total; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(`Emitido em ${emitido} · Engagement Soluções`, margem, lh - 6);
    doc.text(`Página ${i} de ${total}`, lw - margem, lh - 6, { align: 'right' });
  }
  const arq = `resultado-pessoal-analitico_${(nome || 'pessoa').replace(/[^\w]+/g, '-').toLowerCase()}_${ano}-${String(mes + 1).padStart(2, '0')}.pdf`;
  return finalizarPdf(doc, arq, opcoes);
};
