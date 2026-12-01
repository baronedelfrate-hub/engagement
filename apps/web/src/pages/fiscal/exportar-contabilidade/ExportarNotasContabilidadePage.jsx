import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Archive, Loader2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthContext } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { focusNfe } from '@/services/focusNfeService';

const BRL = '#,##0.00';
const fmtData = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');
const limpa = (t) => String(t || '').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
// número da NF-e dentro da chave de acesso (posições 26 a 34)
const numeroDaChave = (chave) => { const c = String(chave || '').replace(/\D/g, ''); return c.length === 44 ? String(Number(c.slice(25, 34))) : ''; };
const base64ParaBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const nomeArquivo = (data, quem, numero, ext) => `${String(data || '').slice(0, 10).replace(/-/g, '.')} - FIN - ${limpa(quem)} - NOTA FISCAL ${limpa(numero)}.${ext}`;

const ExportarNotasContabilidadePage = () => {
  const { company_id: companyId } = useAuthContext();
  const { toast } = useToast();
  const hoje = new Date();
  const [de, setDe] = useState(`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`);
  const [ate, setAte] = useState(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).toISOString().slice(0, 10));
  const [saidas, setSaidas] = useState(true);
  const [entradas, setEntradas] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [progresso, setProgresso] = useState('');
  const [resumo, setResumo] = useState(null);

  const gerar = async () => {
    if (!de || !ate || de > ate) return toast({ title: 'Período inválido', description: 'Informe a data inicial e a final.', variant: 'destructive' });
    if (!saidas && !entradas) return toast({ title: 'Escolha o que exportar', description: 'Marque notas de saída, de entrada ou as duas.', variant: 'destructive' });
    setGerando(true); setResumo(null);
    const zip = new JSZip();
    const indice = []; // { tipo, numero, data, parte, valor, chave, pdf, xml, obs }
    const contagem = { saidas: 0, entradas: 0, semArquivo: 0, arquivos: 0 };
    try {
      // ---------- SAÍDAS: NFS-e emitidas pelo sistema (produção) ----------
      if (saidas) {
        setProgresso('Buscando notas de saída...');
        let q = supabase.from('nfse_servicos').select('id, numero, data_emissao, valor_servico, status, pdf_file_path, xml_file_path, clientes (nome)').eq('status', 'Emitida').gte('data_emissao', de).lte('data_emissao', ate).order('data_emissao');
        if (companyId) q = q.eq('empresa_id', companyId);
        const { data: nfse, error } = await q;
        if (error) throw error;
        const { data: emis } = await supabase.from('focus_nfe_emissoes').select('nota_origem_id').eq('ambiente', 'homologacao');
        const homolog = new Set((emis || []).map((e) => e.nota_origem_id));
        for (const n of (nfse || []).filter((x) => !homolog.has(x.id))) {
          setProgresso(`Saída: NFS-e ${n.numero}...`);
          const item = { tipo: 'Saída (NFS-e)', numero: n.numero, data: n.data_emissao, parte: n.clientes?.nome || '', valor: Number(n.valor_servico) || 0, chave: '', pdf: false, xml: false, obs: '' };
          for (const [campo, ext] of [['pdf_file_path', 'pdf'], ['xml_file_path', 'xml']]) {
            if (!n[campo]) continue;
            try {
              const r = await focusNfe.arquivo(n[campo]);
              if (!r?.base64) throw new Error(r?.error || 'sem conteúdo');
              zip.file(`Saidas/${nomeArquivo(n.data_emissao, n.clientes?.nome, `NFS-e ${n.numero}`, ext)}`, base64ParaBytes(r.base64));
              item[ext] = true; contagem.arquivos += 1;
            } catch (e) { item.obs += `${ext.toUpperCase()}: ${e.message}. `; }
          }
          if (!item.pdf || !item.xml) { contagem.semArquivo += 1; item.obs = item.obs || 'Arquivo não encontrado no sistema.'; }
          contagem.saidas += 1; indice.push(item);
        }
      }

      // ---------- ENTRADAS: notas recebidas (Focus) + entradas lançadas no sistema ----------
      if (entradas) {
        setProgresso('Buscando notas de entrada...');
        const { data: rec, error: e1 } = await supabase.from('focus_nfe_recebidas').select('tipo, chave, numero, nome_emitente, valor_total, data_emissao').gte('data_emissao', `${de}T00:00:00-03:00`).lte('data_emissao', `${ate}T23:59:59-03:00`).order('data_emissao');
        if (e1) throw e1;
        const chaves = new Set();
        for (const n of rec || []) {
          const numero = n.numero || numeroDaChave(n.chave) || n.chave.slice(-9);
          setProgresso(`Entrada: ${n.tipo === 'nfe' ? 'NF-e' : 'NFS-e'} ${numero} (${n.nome_emitente || ''})...`);
          chaves.add(n.chave);
          const rotulo = n.tipo === 'nfe' ? 'NF-e' : 'NFS-e';
          const item = { tipo: `Entrada (${rotulo})`, numero, data: String(n.data_emissao).slice(0, 10), parte: n.nome_emitente || '', valor: Number(n.valor_total) || 0, chave: n.chave, pdf: false, xml: false, obs: '' };
          try {
            const r = await focusNfe.baixar(n.tipo, n.chave, 'pdf');
            if (!r?.base64) throw new Error(r?.error || 'sem conteúdo');
            zip.file(`Entradas/${nomeArquivo(item.data, n.nome_emitente, `${rotulo} ${numero}`, 'pdf')}`, base64ParaBytes(r.base64));
            item.pdf = true; contagem.arquivos += 1;
          } catch (e) { item.obs += `PDF: ${e.message}. `; }
          try {
            const r = await focusNfe.baixar(n.tipo, n.chave, 'xml');
            if (!r?.conteudo) throw new Error('sem conteúdo');
            zip.file(`Entradas/${nomeArquivo(item.data, n.nome_emitente, `${rotulo} ${numero}`, 'xml')}`, r.conteudo);
            item.xml = true; contagem.arquivos += 1;
          } catch (e) { item.obs += `XML: ${e.message}. `; }
          if (!item.pdf || !item.xml) contagem.semArquivo += 1;
          contagem.entradas += 1; indice.push(item);
        }
        // entradas lançadas à mão (sem arquivo no sistema): entram só no índice
        let q2 = supabase.from('notas_entrada').select('numero, tipo_documento, chave_acesso, data_emissao, valor_total, fornecedores (nome)').gte('data_emissao', de).lte('data_emissao', ate).order('data_emissao');
        if (companyId) q2 = q2.eq('empresa_id', companyId);
        const { data: manuais } = await q2;
        for (const n of (manuais || []).filter((x) => !chaves.has(x.chave_acesso))) {
          contagem.entradas += 1; contagem.semArquivo += 1;
          indice.push({ tipo: `Entrada (${n.tipo_documento || 'NF'})`, numero: n.numero, data: n.data_emissao, parte: n.fornecedores?.nome || '', valor: Number(n.valor_total) || 0, chave: n.chave_acesso || '', pdf: false, xml: false, obs: 'Lançada no sistema sem arquivo anexado.' });
        }
      }

      // ---------- índice em Excel ----------
      setProgresso('Montando o índice...');
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Notas');
      ws.addRow([`Notas fiscais de ${fmtData(de)} a ${fmtData(ate)}`]).font = { bold: true, size: 13 };
      ws.addRow([]);
      const cab = ws.addRow(['Tipo', 'Número', 'Data', 'Cliente / fornecedor', 'Valor (R$)', 'PDF', 'XML', 'Chave de acesso', 'Observação']);
      cab.font = { bold: true };
      indice.sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.tipo).localeCompare(String(b.tipo)));
      indice.forEach((i) => { const r = ws.addRow([i.tipo, i.numero, fmtData(i.data), i.parte, i.valor, i.pdf ? 'sim' : 'NÃO', i.xml ? 'sim' : 'NÃO', i.chave, i.obs.trim()]); r.getCell(5).numFmt = BRL; });
      [18, 12, 12, 44, 14, 8, 8, 48, 50].forEach((w, k) => { ws.getColumn(k + 1).width = w; });
      zip.file('Indice das notas.xlsx', await wb.xlsx.writeBuffer());

      if (!indice.length) { toast({ title: 'Nenhuma nota no período', description: 'Não há notas de saída ou entrada neste filtro.' }); setGerando(false); setProgresso(''); return; }
      setProgresso('Compactando...');
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      saveAs(blob, `Notas fiscais ${de.replace(/-/g, '.')} a ${ate.replace(/-/g, '.')}.zip`);
      setResumo({ ...contagem });
      toast({ title: 'Arquivo gerado', description: `${contagem.saidas} nota(s) de saída e ${contagem.entradas} de entrada; ${contagem.arquivos} arquivos no zip.` });
    } catch (e) {
      toast({ title: 'Não foi possível gerar o arquivo', description: e.message, variant: 'destructive' });
    }
    setGerando(false); setProgresso('');
  };

  return (
    <>
      <Helmet><title>Exportar notas para a contabilidade</title></Helmet>
      <PageHeader title="Exportar notas para a contabilidade" icon={Archive}
        description="Gera um arquivo .zip com as notas de saída e de entrada do período (PDF + XML) e um índice em Excel." />
      <Card><CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div><Label>De</Label><Input type="date" value={de} onChange={(e) => setDe(e.target.value)} className="h-9 w-44" /></div>
          <div><Label>Até</Label><Input type="date" value={ate} onChange={(e) => setAte(e.target.value)} className="h-9 w-44" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saidas} onChange={(e) => setSaidas(e.target.checked)} /> Notas de saída (NFS-e emitidas pelo sistema)</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={entradas} onChange={(e) => setEntradas(e.target.checked)} /> Notas de entrada</label>
          <Button onClick={gerar} disabled={gerando} className="gap-2">{gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />} Gerar .zip</Button>
        </div>
        {progresso && <p className="text-sm text-muted-foreground">{progresso}</p>}
        {resumo && (
          <div className="text-sm border rounded-md p-3 bg-muted/40">
            <p><b>{resumo.saidas}</b> nota(s) de saída e <b>{resumo.entradas}</b> de entrada · <b>{resumo.arquivos}</b> arquivos no zip.</p>
            {resumo.semArquivo > 0 && <p className="text-amber-700 mt-1">{resumo.semArquivo} nota(s) estão sem PDF e/ou XML. Elas aparecem no índice (planilha) marcadas com "NÃO".</p>}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Saídas: só as NFS-e emitidas pelo sistema em produção (notas de homologação ficam de fora). Entradas: notas recebidas pela Focus NFe, mais as lançadas no sistema (estas vão só no índice, pois não têm arquivo).</p>
      </CardContent></Card>
    </>
  );
};

export default ExportarNotasContabilidadePage;
