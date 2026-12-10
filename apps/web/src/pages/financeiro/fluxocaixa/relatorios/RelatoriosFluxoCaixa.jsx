import { carregarMovimentos } from '../fluxoCaixaUtils';
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Filter, Eye, AlertCircle, RefreshCcw, WifiOff, Loader2, FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import SelecionarColunasFluxo from './components/SelecionarColunasFluxo';
import { formatDateOnly } from '@/lib/dateUtils';
import { useAuthContext } from '@/contexts/AuthContext';
import { gerarFluxoCaixaPdf, gerarFluxoCaixaExcel, projecaoCaixa } from '@/lib/relatorioFluxoCaixaExport';
import { comImpressao } from '@/lib/pdfSaida';
import { posicaoDeCaixa } from '@/lib/dashboardData';

const RelatoriosFluxoCaixa = () => {
  const [filters, setFilters] = useState({
    dataInicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    dataFim: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0],
    tipo: 'TODOS',
    status: 'TODOS',
    categoria: '',
    incluirProvisoes: true,
    busca: '',
    projeto: 'TODOS', // 'TODOS' | 'SEM' | id do projeto
  });

  const [rawData, setRawData] = useState([]);
  const [centrosCustoMap, setCentrosCustoMap] = useState({});
  const [selectedColumns, setSelectedColumns] = useState(['data', 'documento', 'tipo', 'status', 'entidade', 'categoria', 'subcategoria', 'descricao', 'valor']);
  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);

  const { company_id } = useAuthContext();
  const [empresa, setEmpresa] = useState(null);
  const [exportando, setExportando] = useState(null); // 'pdf' | 'excel' | null

  useEffect(() => {
    if (!company_id) { setEmpresa(null); return; }
    supabase.from('empresas').select('razao_social, nome_fantasia, cnpj').eq('id', company_id).single().then(({ data: e }) => setEmpresa(e));
  }, [company_id]);

  const [saldoBanco, setSaldoBanco] = useState(null);
  useEffect(() => {
    if (!company_id) { setSaldoBanco(null); return; }
    posicaoDeCaixa(company_id).then((p) => setSaldoBanco(p.caixa)).catch(() => setSaldoBanco(null));
  }, [company_id]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, [filters.dataInicio, filters.dataFim, filters.incluirProvisoes]);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // base única: títulos (previsto, pelo vencimento) e baixas (realizado, pela data do pagamento)
      const data = (await carregarMovimentos({ inicio: filters.dataInicio, fim: filters.dataFim, incluirProvisoes: filters.incluirProvisoes }))
        .sort((a, b) => (a.data_movimentacao < b.data_movimentacao ? 1 : a.data_movimentacao > b.data_movimentacao ? -1 : 0));
      const centroIds = [...new Set((data || []).map(m => m.centro_custo_id).filter(Boolean))];
      let map = {};
      if (centroIds.length > 0) {
        const { data: centros } = await supabase.from('centros_custo').select('id, codigo, nome').in('id', centroIds);
        (centros || []).forEach(c => { map[c.id] = c; });
      }
      setCentrosCustoMap(map);
      setRawData(data || []);
    } catch (error) {
      console.error("Erro ao carregar relatório:", error);
      setError({
          message: "Falha ao carregar os dados do fluxo de caixa.",
          details: error.message
      });
      toast({
        title: "Erro ao carregar dados",
        description: "Não foi possível gerar o relatório.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const projetosDoPeriodo = [...new Map(rawData.filter(i => i.projeto_id).map(i => [i.projeto_id, i.projeto])).entries()]
    .sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR'));

  const data = rawData.filter(item => {
    if (filters.tipo !== 'TODOS' && item.tipo !== filters.tipo) return false;
    if (filters.status !== 'TODOS' && item.status !== filters.status) return false;
    if (filters.projeto === 'SEM' && item.projeto_id) return false;
    if (filters.projeto !== 'TODOS' && filters.projeto !== 'SEM' && item.projeto_id !== filters.projeto) return false;
    if (filters.busca && !`${item.numero_titulo || ''} ${item.entidade || ''} ${item.descricao || ''}`.toLowerCase().includes(filters.busca.toLowerCase())) return false;
    if (filters.categoria && !`${item.categoria || ''} ${item.subcategoria || ''}`.toLowerCase().includes(filters.categoria.toLowerCase())) return false;
    return true;
  });

  const exportar = async (formato) => {
    if (selectedColumns.length === 0) {
      toast({ title: 'Atenção', description: 'Selecione ao menos uma coluna em "Configurar Colunas".', variant: 'destructive' });
      return;
    }
    setExportando(formato);
    try {
      const gerar = formato === 'pdf' ? gerarFluxoCaixaPdf : formato === 'imprimir' ? (a) => comImpressao(() => gerarFluxoCaixaPdf(a)) : gerarFluxoCaixaExcel;
      const nome = await gerar({ empresa, filtros: { ...filters, projetoNome: projetosDoPeriodo.find(([id]) => id === filters.projeto)?.[1] }, linhas: data, saldoBanco, colunas: selectedColumns, centrosMap: centrosCustoMap });
      toast({ title: formato === 'imprimir' ? 'Impressão preparada' : formato === 'pdf' ? 'PDF gerado' : 'Planilha gerada', description: formato === 'imprimir' ? 'Escolha a impressora na janela que abriu.' : `Arquivo ${nome} baixado.` });
    } catch (e) {
      toast({ title: 'Erro ao exportar', description: e.message || 'Tente novamente.', variant: 'destructive' });
    } finally {
      setExportando(null);
    }
  };

  const calculateTotals = () => {
      const prev = data.filter(i => i.status === 'Previsto').reduce((acc, i) => acc + parseFloat(i.valor || 0), 0);
      const real = data.filter(i => i.status === 'Realizado').reduce((acc, i) => acc + parseFloat(i.valor || 0), 0);
      return { prev, real };
  };

  const totals = calculateTotals();

  if (error) {
    return (
        <div className="flex flex-col items-center justify-center h-96 p-6 bg-background rounded-lg shadow-sm border">
             <WifiOff className="h-10 w-10 text-muted-foreground mb-4" />
             <h3 className="text-lg font-semibold text-foreground">Erro de Carregamento</h3>
             <p className="text-muted-foreground mb-4 text-center max-w-xs">{error.message}</p>
             <Button onClick={loadData} variant="outline" className="gap-2">
                 <RefreshCcw className="h-4 w-4" /> Tentar Agora
             </Button>
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10 p-6">
      <Helmet><title>Relatórios - Fluxo de Caixa</title></Helmet>

      <PageHeader
        title="Relatórios de Fluxo de Caixa"
        description="Listagem detalhada de movimentações para análise e conferência."
        breadcrumb={[
            { label: 'Financeiro' },
            { label: 'Fluxo de Caixa', path: '/financeiro/fluxo-caixa' },
            { label: 'Relatórios' }
        ]}
      />

      {/* Filters Section */}
      <Card className="bg-muted border-border">
        <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium uppercase text-muted-foreground flex items-center gap-2">
                <Filter className="w-4 h-4" /> Filtros do Relatório
            </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Tipo</label>
                <Select value={filters.tipo} onValueChange={v => setFilters({...filters, tipo: v})}>
                    <SelectTrigger className="bg-background h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="TODOS">Todos</SelectItem>
                        <SelectItem value="Receita">Entradas (Receita)</SelectItem>
                        <SelectItem value="Despesa">Saídas (Despesa)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Status</label>
                <Select value={filters.status} onValueChange={v => setFilters({...filters, status: v})}>
                    <SelectTrigger className="bg-background h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="TODOS">Todos</SelectItem>
                        <SelectItem value="Previsto">Previsto</SelectItem>
                        <SelectItem value="Realizado">Realizado</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Data Início</label>
                <Input type="date" className="bg-background h-9" value={filters.dataInicio} onChange={e => setFilters({...filters, dataInicio: e.target.value})} />
            </div>
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Data Fim</label>
                <Input type="date" className="bg-background h-9" value={filters.dataFim} onChange={e => setFilters({...filters, dataFim: e.target.value})} />
            </div>
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Categoria / Subcategoria (Busca)</label>
                <Input
                    placeholder="Categoria ou subcategoria..."
                    className="bg-background h-9"
                    value={filters.categoria}
                    onChange={e => setFilters({...filters, categoria: e.target.value})}
                />
            </div>
            <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Projeto / obra</label>
                <Select value={filters.projeto} onValueChange={v => setFilters({...filters, projeto: v})}>
                    <SelectTrigger className="bg-background h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="TODOS">Todos</SelectItem>
                        <SelectItem value="SEM">Não se aplica</SelectItem>
                        {projetosDoPeriodo.map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">Nº do título / favorecido (Busca)</label>
                <Input
                    placeholder="Número do título, cliente ou fornecedor..."
                    className="bg-background h-9"
                    value={filters.busca}
                    onChange={e => setFilters({...filters, busca: e.target.value})}
                />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none md:col-span-3">
                <Checkbox checked={filters.incluirProvisoes} onCheckedChange={(v) => setFilters({...filters, incluirProvisoes: v === true})} />
                Incluir provisões (o que ainda não virou lançamento real) no previsto
            </label>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-background">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-2" />
            <p className="text-sm text-muted-foreground">Atualizando relatório...</p>
        </div>
      ) : (
        <>
            {/* Posição de caixa: saldo do banco + a entrar - a sair = saldo projetado */}
            {(() => {
              const p = projecaoCaixa(data, saldoBanco);
              const br = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
              return (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="border-l-4 border-l-slate-400"><CardContent className="p-4">
                    <p className="text-xs text-muted-foreground uppercase font-bold">Saldo atual nos bancos</p>
                    <h3 className="text-xl font-mono font-bold">{p.saldoBanco === null ? 'sem extrato' : br(p.saldoBanco)}</h3>
                  </CardContent></Card>
                  <Card className="border-l-4 border-l-emerald-500"><CardContent className="p-4">
                    <p className="text-xs text-muted-foreground uppercase font-bold">A entrar (previsto)</p>
                    <h3 className="text-xl font-mono font-bold text-emerald-600">{br(p.entradas)}</h3>
                  </CardContent></Card>
                  <Card className="border-l-4 border-l-red-500"><CardContent className="p-4">
                    <p className="text-xs text-muted-foreground uppercase font-bold">A sair (previsto)</p>
                    <h3 className="text-xl font-mono font-bold text-red-600">{br(p.saidas)}</h3>
                  </CardContent></Card>
                  <Card className="border-l-4 border-l-blue-500"><CardContent className="p-4">
                    <p className="text-xs text-muted-foreground uppercase font-bold">Saldo projetado</p>
                    <h3 className={`text-xl font-mono font-bold ${p.saldoFinal !== null && p.saldoFinal < 0 ? 'text-red-600' : 'text-blue-600'}`}>{p.saldoFinal === null ? '-' : br(p.saldoFinal)}</h3>
                  </CardContent></Card>
                </div>
              );
            })()}

            {/* Table */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between py-4">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Eye className="w-4 h-4 text-muted-foreground" /> Dados
                    </CardTitle>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setIsColumnModalOpen(true)}>
                            Configurar Colunas
                        </Button>
                        <Button variant="outline" size="sm" className="gap-2" disabled={isLoading || data.length === 0 || exportando !== null} onClick={() => exportar('pdf')}>
                            {exportando === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Exportar PDF
                        </Button>
                        <Button variant="outline" size="sm" className="gap-2" disabled={isLoading || data.length === 0 || exportando !== null} onClick={() => exportar('imprimir')}>
                            {exportando === 'imprimir' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} Imprimir
                        </Button>
                        <Button variant="outline" size="sm" className="gap-2" disabled={isLoading || data.length === 0 || exportando !== null} onClick={() => exportar('excel')}>
                            {exportando === 'excel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} Exportar Excel
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border overflow-x-auto max-h-[600px]">
                        <Table>
                            <TableHeader className="bg-muted sticky top-0 z-10 shadow-sm">
                                <TableRow>
                                    {selectedColumns.includes('data') && <TableHead className="w-[120px]">Data</TableHead>}
                                    {selectedColumns.includes('documento') && <TableHead>Nº do título</TableHead>}
                                    {selectedColumns.includes('tipo') && <TableHead className="w-[100px]">Tipo</TableHead>}
                                    {selectedColumns.includes('status') && <TableHead className="w-[100px]">Status</TableHead>}
                                    {selectedColumns.includes('entidade') && <TableHead>Cliente / Fornecedor</TableHead>}
                                    {selectedColumns.includes('categoria') && <TableHead>Categoria</TableHead>}
                                    {selectedColumns.includes('subcategoria') && <TableHead>Subcategoria</TableHead>}
                                    {selectedColumns.includes('centroCusto') && <TableHead>Centro de Custo</TableHead>}
                                    {selectedColumns.includes('projeto') && <TableHead>Projeto</TableHead>}
                                    {selectedColumns.includes('descricao') && <TableHead>Descrição</TableHead>}
                                    {selectedColumns.includes('valor') && <TableHead className="text-right w-[140px]">Valor</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={selectedColumns.length} className="text-center py-8 text-muted-foreground">
                                            <div className="flex flex-col items-center gap-2">
                                            <AlertCircle className="w-8 h-8 opacity-20" />
                                            <p>Nenhum dado encontrado para os filtros selecionados.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    data.map((item) => (
                                        <TableRow key={item.id} className="hover:bg-muted">
                                            {selectedColumns.includes('data') && <TableCell className="font-mono text-xs">{formatDateOnly(item.data_movimentacao)}</TableCell>}
                                            {selectedColumns.includes('documento') && <TableCell className="font-mono text-xs">{item.numero_titulo || '-'}</TableCell>}
                                            {selectedColumns.includes('tipo') && (
                                                <TableCell>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.tipo === 'Receita' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400'}`}>
                                                        {item.tipo === 'Receita' ? 'Entrada' : 'Saída'}
                                                    </span>
                                                </TableCell>
                                            )}
                                            {selectedColumns.includes('status') && (
                                                <TableCell>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === 'Realizado' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30 dark:text-yellow-400'}`}>
                                                        {item.status}
                                                    </span>
                                                </TableCell>
                                            )}
                                            {selectedColumns.includes('entidade') && <TableCell className="text-xs">{item.entidade || '-'}</TableCell>}
                                            {selectedColumns.includes('categoria') && <TableCell className="text-xs font-medium">{item.categoria}</TableCell>}
                                            {selectedColumns.includes('subcategoria') && <TableCell className="text-xs text-muted-foreground">{item.subcategoria || '-'}</TableCell>}
                                            {selectedColumns.includes('centroCusto') && <TableCell className="text-xs text-muted-foreground">{centrosCustoMap[item.centro_custo_id] ? `${centrosCustoMap[item.centro_custo_id].codigo} - ${centrosCustoMap[item.centro_custo_id].nome}` : '-'}</TableCell>}
                                            {selectedColumns.includes('projeto') && <TableCell className="text-xs text-muted-foreground">{item.projeto || 'Não se aplica'}</TableCell>}
                                            {selectedColumns.includes('descricao') && <TableCell className="text-xs text-muted-foreground truncate max-w-[200px]">{item.descricao}</TableCell>}
                                            {selectedColumns.includes('valor') && <TableCell className={`text-right font-mono text-xs font-bold ${item.tipo === 'Receita' ? 'text-emerald-600' : 'text-red-600'}`}>{parseFloat(item.valor || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</TableCell>}
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </>
      )}

      <SelecionarColunasFluxo
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        selectedColumns={selectedColumns}
        onSave={setSelectedColumns}
      />
    </div>
  );
};

export default RelatoriosFluxoCaixa;
