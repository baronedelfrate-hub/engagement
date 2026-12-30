import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { erpServices } from '@/lib/erpServices';
import CRUDTable from '@/components/CRUDTable';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/services/supabaseClient';
import { cnpjService } from '@/lib/cnpjService';
import { REGIMES, camposRegime } from '@/lib/regimeTributario';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const FornecedoresList = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ field: 'created_at', order: 'desc' });
  const [atualizando, setAtualizando] = useState(null); // { feitos, total, mudaram, falhas }

  // Consulta o regime de todos os fornecedores PJ, um por vez (com pausa para a API pública não bloquear).
  // Pula quem foi consultado nos últimos 30 dias.
  const atualizarRegimes = async () => {
    const { data: lista, error } = await supabase.from('fornecedores').select('id, nome, cnpj, regime_tributario, regime_consultado_em');
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    const limite = Date.now() - 30 * 24 * 3600 * 1000;
    const alvo = (lista || []).filter((f) => String(f.cnpj || '').replace(/\D/g, '').length === 14
      && (!f.regime_consultado_em || f.regime_tributario === 'nao_identificado' || new Date(f.regime_consultado_em).getTime() < limite));
    if (alvo.length === 0) { toast({ title: 'Tudo em dia', description: 'Todos os fornecedores PJ foram consultados nos últimos 30 dias.' }); return; }
    const estado = { feitos: 0, total: alvo.length, mudaram: [], falhas: 0 };
    setAtualizando({ ...estado });
    for (const f of alvo) {
      // As APIs públicas limitam consultas seguidas: tenta de novo com pausas maiores antes de desistir
      let res = await cnpjService.fetchCnpjData(f.cnpj);
      for (const pausa of [8000, 20000, 40000]) {
        if (res.success || res.errorType === 'NOT_FOUND' || res.errorType === 'INVALID_FORMAT') break;
        await esperar(pausa);
        res = await cnpjService.fetchCnpjData(f.cnpj);
      }
      if (res.success && res.data.regime) {
        const campos = camposRegime(res.data.regime);
        const { error: e2 } = await supabase.from('fornecedores').update(campos).eq('id', f.id);
        if (e2) estado.falhas += 1;
        else if (f.regime_tributario && f.regime_tributario !== campos.regime_tributario) estado.mudaram.push(`${f.nome}: ${REGIMES[f.regime_tributario]?.rotulo} → ${REGIMES[campos.regime_tributario]?.rotulo}`);
      } else {
        estado.falhas += 1;
      }
      estado.feitos += 1;
      setAtualizando({ ...estado });
      await esperar(3000);
    }
    setAtualizando(null);
    toast({
      title: 'Regimes atualizados',
      description: `${estado.feitos - estado.falhas} consultados, ${estado.falhas} sem resposta.` + (estado.falhas ? ' Clique de novo para tentar os que faltaram.' : '') + (estado.mudaram.length ? ` Mudaram de regime: ${estado.mudaram.join('; ')}.` : ' Nenhum mudou de regime.'),
      duration: 15000
    });
    fetchData(pagination.page);
  };

  const fetchData = async (page = 1, searchTerm = search) => {
    setLoading(true);
    const res = await erpServices.fornecedores.list({
      page,
      limit: pagination.limit,
      search: searchTerm,
      sortBy: sort.field,
      sortOrder: sort.order,
      searchColumns: ['nome', 'email', 'cnpj']
    });

    if (res.success) {
      setData(res.data);
      setPagination({ 
        page: res.page, 
        limit: res.limit, 
        total: res.total, 
        totalPages: res.totalPages 
      });
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [sort]);

  const handleDelete = async (id) => {
    const res = await erpServices.fornecedores.delete(id);
    if (res.success) {
      toast({ title: 'Sucesso', description: 'Fornecedor removido com sucesso.' });
      fetchData(pagination.page);
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
    }
  };

  const columns = [
    { 
      header: 'Razão Social', 
      accessorKey: 'nome', 
      sortable: true,
      cell: ({ row }) => <span className="text-foreground font-medium">{row.nome}</span>
    },
    { 
      header: 'CNPJ', 
      accessorKey: 'cnpj', 
      sortable: true,
      cell: ({ row }) => <span className="text-foreground font-mono">{row.cnpj}</span>
    },
    { 
      header: 'Email', 
      accessorKey: 'email', 
      sortable: true,
      cell: ({ row }) => <span className="text-foreground">{row.email}</span>
    },
    { 
      header: 'Telefone', 
      accessorKey: 'telefone',
      cell: ({ row }) => <span className="text-foreground">{row.telefone}</span>
    },
    { 
      header: 'Cidade', 
      accessorKey: 'cidade', 
      sortable: true,
      cell: ({ row }) => <span className="text-foreground">{row.cidade}</span>
    },
    {
      header: 'Regime',
      accessorKey: 'regime_tributario',
      sortable: true,
      cell: ({ row }) => row.regime_tributario
        ? <Badge className={REGIMES[row.regime_tributario]?.classe}>{REGIMES[row.regime_tributario]?.rotulo}</Badge>
        : <span className="text-muted-foreground text-xs">—</span>
    },
    { 
        header: 'Status', 
        accessorKey: 'status',
        cell: ({ row }) => (
            <Badge variant={row.status === 'ativo' ? 'success' : 'secondary'} className={row.status === 'ativo' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-muted text-foreground'}>
                {row.status === 'ativo' ? 'Ativo' : 'Inativo'}
            </Badge>
        )
    }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto min-h-screen bg-muted">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
        {atualizando && (
          <span className="text-sm text-muted-foreground">
            Consultando regime na Receita: {atualizando.feitos} de {atualizando.total}… (não feche esta página)
          </span>
        )}
        <Button variant="outline" size="sm" onClick={atualizarRegimes} disabled={!!atualizando}>
          {atualizando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Atualizar regime tributário de todos
        </Button>
      </div>
      <CRUDTable
        title={<span className="text-foreground">Gerenciamento de Fornecedores</span>}
        columns={columns}
        data={data}
        loading={loading}
        pagination={pagination}
        onPageChange={(page) => fetchData(page)}
        onSearch={(term) => {
            setSearch(term);
            fetchData(1, term);
        }}
        onSort={(field) => setSort(prev => ({ 
            field, 
            order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc' 
        }))}
        onCreate={() => navigate('/cadastros/fornecedores/novo')}
        onEdit={(row) => navigate(`/cadastros/fornecedores/${row.id}`)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default FornecedoresList;