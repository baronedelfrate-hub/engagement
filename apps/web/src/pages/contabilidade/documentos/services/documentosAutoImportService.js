import { supabase } from '@/lib/customSupabaseClient';

const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Verifica se o documento já existe NA EMPRESA (evita colisão de números entre empresas e duplicidade).
const jaExiste = async (empresaId, origem, { numero, descricao }) => {
  let q = supabase.from('documentos_contabilidade').select('id').eq('empresa_id', empresaId).eq('origem', origem);
  if (numero != null) q = q.eq('numero', String(numero));
  if (descricao != null) q = q.eq('descricao', descricao);
  const { data } = await q.limit(1);
  return !!(data && data.length);
};

export const documentosAutoImportService = {
  
  async createHistorico(documentoId, acao, observacoes = '') {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('documentos_historico').insert([{
      documento_id: documentoId,
      acao,
      status_novo: 'Pendente',
      usuario_id: user?.id,
      observacoes
    }]);
  },

  async importNFEntrada(empresaId, competencia) {
    try {
      const [year, month] = competencia.split('-');
      const startDate = `${year}-${month}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const { data: notas, error } = await supabase
        .from('notas_entrada')
        .select('*')
        .eq('empresa_id', empresaId)
        .gte('data_entrada', startDate)
        .lte('data_entrada', endDate)
        .eq('integrado_contabil', false);

      if (error) throw error;
      if (!notas || notas.length === 0) return 0;

      const ids = [...new Set(notas.map((n) => n.fornecedor_id).filter(Boolean))];
      const fornecedores = {};
      if (ids.length) {
        const { data: fs } = await supabase.from('fornecedores').select('id, nome').in('id', ids);
        (fs || []).forEach((f) => { fornecedores[f.id] = f.nome; });
      }
      let imported = 0;
      for (const nf of notas) {
        // Check if already exists by numero and origem
        const exists = await jaExiste(empresaId, 'notas_entrada', { numero: nf.numero });
        if (!exists) {
          const { data: doc } = await supabase.from('documentos_contabilidade').insert([{
            empresa_id: empresaId,
            tipo: 'NF entrada',
            origem: 'notas_entrada',
            numero: nf.numero,
            descricao: `${nf.tipo_documento || 'NF'} ${nf.numero} - ${fornecedores[nf.fornecedor_id] || 'Fornecedor'} - ${brl(nf.valor_total)}`,
            competencia,
            arquivo_url: nf.xml_file_path || nf.pdf_file_path,
            data_inclusao: new Date().toISOString().split('T')[0],
            status: 'Pendente',
            observacoes: 'Importado automaticamente do Fiscal'
          }]).select().single();

          if (doc) {
            await this.createHistorico(doc.id, 'Adicionado', 'Importação automática NF Entrada');
            await supabase.from('notas_entrada').update({ integrado_contabil: true }).eq('id', nf.id);
            imported++;
          }
        }
      }
      return imported;
    } catch (err) {
      console.error('Error importing NF Entrada:', err);
      return 0;
    }
  },

  async importNFSaida(empresaId, competencia) {
    try {
      const [year, month] = competencia.split('-');
      const startDate = `${year}-${month}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const { data: notas, error } = await supabase
        .from('nfe_produtos')
        .select('*')
        .eq('empresa_id', empresaId)
        .gte('data_emissao', startDate)
        .lte('data_emissao', endDate)
        .eq('integrado_contabil', false)
        .neq('status', 'Cancelada');

      if (error) throw error;
      if (!notas || notas.length === 0) return 0;

      let imported = 0;
      for (const nf of notas) {
        const exists = await jaExiste(empresaId, 'nfe_produtos', { numero: nf.numero });
        if (!exists) {
          const { data: doc } = await supabase.from('documentos_contabilidade').insert([{
            empresa_id: empresaId,
            tipo: 'NF saída',
            origem: 'nfe_produtos',
            numero: nf.numero,
            descricao: `NF Saída ${nf.numero} - Venda de Produtos`,
            competencia,
            arquivo_url: nf.xml_file_path || nf.danfe_file_path,
            data_inclusao: new Date().toISOString().split('T')[0],
            status: 'Pendente',
            observacoes: 'Importado automaticamente do Fiscal'
          }]).select().single();

          if (doc) {
            await this.createHistorico(doc.id, 'Adicionado', 'Importação automática NF Saída');
            await supabase.from('nfe_produtos').update({ integrado_contabil: true }).eq('id', nf.id);
            imported++;
          }
        }
      }
      return imported;
    } catch (err) {
      console.error('Error importing NF Saída:', err);
      return 0;
    }
  },

  async importNFSe(empresaId, competencia) {
    try {
      const [year, month] = competencia.split('-');
      const startDate = `${year}-${month}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const { data: notas, error } = await supabase
        .from('nfse_servicos')
        .select('id, numero, valor_servico, data_emissao, clientes (nome)')
        .eq('empresa_id', empresaId)
        .eq('status', 'Emitida')
        .gte('data_emissao', startDate)
        .lte('data_emissao', endDate);
      if (error) throw error;
      if (!notas || notas.length === 0) return 0;

      // Notas emitidas em homologação não têm validade fiscal e não vão para a contabilidade.
      const { data: emis } = await supabase.from('focus_nfe_emissoes').select('nota_origem_id').eq('ambiente', 'homologacao');
      const homolog = new Set((emis || []).map((e) => e.nota_origem_id));

      let imported = 0;
      for (const nf of notas) {
        if (homolog.has(nf.id) || !nf.numero) continue;
        if (await jaExiste(empresaId, 'nfse_emitida', { numero: nf.numero })) continue;
        const { data: doc } = await supabase.from('documentos_contabilidade').insert([{
          empresa_id: empresaId,
          tipo: 'NF saída',
          origem: 'nfse_emitida',
          numero: String(nf.numero),
          descricao: `NFS-e ${nf.numero} - ${nf.clientes?.nome || 'Tomador'} - ${brl(nf.valor_servico)}`,
          competencia,
          data_inclusao: new Date().toISOString().split('T')[0],
          status: 'Pendente',
          observacoes: 'Importado automaticamente do Fiscal (NFS-e emitida)'
        }]).select().single();
        if (doc) {
          await this.createHistorico(doc.id, 'Adicionado', 'Importação automática NFS-e emitida');
          imported++;
        }
      }
      return imported;
    } catch (err) {
      console.error('Error importing NFS-e:', err);
      return 0;
    }
  },

  async importImpostos(empresaId, competencia) {
    try {
      // A competência vem como yyyy-MM, mas a Apuração grava o período como MM/yyyy
      const [ano, mes] = competencia.split('-');
      const periodoApuracao = `${mes}/${ano}`;

      const { data: impostos, error } = await supabase
        .from('apuracao_impostos')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('periodo_referencia', periodoApuracao);

      if (error) throw error;
      if (!impostos || impostos.length === 0) return 0;

      let imported = 0;
      for (const imp of impostos) {
        const desc = `Apuração ${imp.tipo_imposto} - Ref: ${imp.periodo_referencia}`;
        const exists = await jaExiste(empresaId, 'apuracao_impostos', { descricao: desc });
        if (!exists) {
          const { data: doc } = await supabase.from('documentos_contabilidade').insert([{
            empresa_id: empresaId,
            tipo: 'Imposto',
            origem: 'apuracao_impostos',
            descricao: desc,
            competencia,
            data_inclusao: new Date().toISOString().split('T')[0],
            status: 'Pendente',
            observacoes: 'Importado automaticamente da Apuração'
          }]).select().single();

          if (doc) {
            await this.createHistorico(doc.id, 'Adicionado', 'Importação automática Apuração de Imposto');
            imported++;
          }
        }
      }
      return imported;
    } catch (err) {
      console.error('Error importing Impostos:', err);
      return 0;
    }
  },

  async syncAllDocuments(empresaId, competencia) {
    const results = { nfEntrada: 0, nfSaida: 0, nfse: 0, impostos: 0, error: null };
    try {
      results.nfEntrada = await this.importNFEntrada(empresaId, competencia);
      results.nfSaida = await this.importNFSaida(empresaId, competencia);
      results.nfse = await this.importNFSe(empresaId, competencia);
      results.impostos = await this.importImpostos(empresaId, competencia);
      return results;
    } catch (err) {
      console.error('Sync error:', err);
      results.error = err.message;
      return results;
    }
  }
};