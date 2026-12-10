import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, FileBarChart, ListTree } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FluxoCaixaTabela from './FluxoCaixaTabela';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { fetchFluxoCaixaData, fetchVencidos, intervaloDoPeriodo, PERIODOS_FLUXO, MAX_DIAS_FLUXO, AGRUPAMENTOS_FLUXO, descreverLinha, diasEntre, formatarDataBR, formatCurrency } from './fluxoCaixaUtils';
import FluxoCaixaDashboardChart from './FluxoCaixaDashboardChart';
import DrilldownModal from './components/DrilldownModal';
import { useToast } from '@/components/ui/use-toast';
import { useAuthContext } from '@/contexts/AuthContext';
import { posicaoDeCaixa } from '@/lib/dashboardData';

// Fluxo de caixa a partir da Movimentação Financeira (base única):
// previsto = títulos pelo vencimento; realizado = baixas pela data do pagamento/recebimento.
function FluxoCaixaDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState('mes');
  const [incluirProvisoes, setIncluirProvisoes] = useState(true);
  const [agruparPor, setAgruparPor] = useState('centro');
  // período personalizado: o que o usuário digita (rascunho) e o que foi aplicado de fato
  const [rascunho, setRascunho] = useState(intervaloDoPeriodo('mes'));
  const [intervaloCustom, setIntervaloCustom] = useState(intervaloDoPeriodo('mes'));
  const [matrixData, setMatrixData] = useState(null);
  const [chartTimeline, setChartTimeline] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [vencidos, setVencidos] = useState(null);
  const { company_id: companyId } = useAuthContext();
  const [posicao, setPosicao] = useState(null); // saldo dos bancos hoje e uso do limite

  const [isDrilldownModalOpen, setIsDrilldownModalOpen] = useState(false);
  const [drilldownItems, setDrilldownItems] = useState([]);
  const [drilldownTitle, setDrilldownTitle] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const intervalo = periodo === 'personalizado' ? intervaloCustom : intervaloDoPeriodo(periodo);
      const [result, venc, pos] = await Promise.all([
        fetchFluxoCaixaData({ ...intervalo, incluirProvisoes, agruparPor }),
        fetchVencidos(),
        companyId ? posicaoDeCaixa(companyId).catch(() => null) : Promise.resolve(null),
      ]);
      setPosicao(pos);
      setMatrixData(result.matrix);
      setChartTimeline(result.chartTimeline);
      setMovimentacoes(result.movimentacoes);
      setVencidos(venc);
    } catch (error) {
      console.error('[FluxoCaixaDashboard] Erro ao carregar dados:', error);
      toast({ title: "Erro", description: "Não foi possível carregar o fluxo de caixa.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast, periodo, intervaloCustom, incluirProvisoes, agruparPor, companyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const aplicarPersonalizado = () => {
    const { inicio, fim } = rascunho;
    if (!inicio || !fim) {
      toast({ title: 'Atenção', description: 'Informe a data inicial e a data final.', variant: 'destructive' });
      return;
    }
    if (fim < inicio) {
      toast({ title: 'Atenção', description: 'A data final não pode ser anterior à data inicial.', variant: 'destructive' });
      return;
    }
    if (diasEntre(inicio, fim) > MAX_DIAS_FLUXO) {
      toast({ title: 'Período muito longo', description: `A tabela diária comporta até ${MAX_DIAS_FLUXO} dias. Para períodos maiores, use os Relatórios.`, variant: 'destructive' });
      return;
    }
    setIntervaloCustom({ inicio, fim });
  };

  const handleCellClick = useCallback((row, day, type) => {
    const status = type === 'previsto' ? 'Previsto' : 'Realizado';
    const items = movimentacoes.filter(m => {
      return descreverLinha(m, agruparPor).id === row.id && m.data_movimentacao === day.key && m.status === status;
    }).map(m => ({
      data: m.data_movimentacao,
      descricao: m.descricao,
      categoria: m.categoria,
      subcategoria: m.subcategoria,
      documento: m.numero_titulo,
      favorecido: m.entidade,
      tipo: m.status?.toUpperCase(),
      valor: m.tipo === 'Despesa' ? -parseFloat(m.valor || 0) : parseFloat(m.valor || 0),
    }));

    setDrilldownItems(items);
    setDrilldownTitle(`${row.name} — ${day.label} (${status})`);
    setIsDrilldownModalOpen(true);
  }, [movimentacoes, agruparPor]);

  // Totais do período: previsto, realizado até hoje e o que ainda falta (previsto de títulos ainda em aberto)
  const resumoPeriodo = (() => {
    const soma = (tipo, filtro) => movimentacoes.filter((m) => m.tipo === tipo && filtro(m)).reduce((acc, m) => acc + (Number(m.valor) || 0), 0);
    const por = (tipo) => ({
      previsto: soma(tipo, (m) => m.status === 'Previsto'),
      realizado: soma(tipo, (m) => m.status === 'Realizado'),
      falta: soma(tipo, (m) => m.status === 'Previsto' && !m.titulo_pago),
    });
    return { entradas: por('Receita'), saidas: por('Despesa') };
  })();

  const rotuloPeriodo = periodo === 'personalizado'
    ? `${formatarDataBR(intervaloCustom.inicio)} a ${formatarDataBR(intervaloCustom.fim)}`
    : PERIODOS_FLUXO.find((p) => p.valor === periodo)?.rotulo?.toLowerCase();
  const temVencidos = vencidos && (vencidos.aPagar.qtd > 0 || vencidos.aReceber.qtd > 0);

  return (
    <>
      <Helmet>
        <title>Fluxo de Caixa - Engagement ERP</title>
        <meta name="description" content="Acompanhe o fluxo de caixa da sua empresa." />
      </Helmet>

      <PageHeader
        title="Fluxo de Caixa"
        description="Previsto (títulos pelo vencimento) x realizado (baixas pela data do pagamento), a partir da Movimentação Financeira."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger className="w-44 bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PERIODOS_FLUXO.map((p) => <SelectItem key={p.valor} value={p.valor}>{p.rotulo}</SelectItem>)}
              </SelectContent>
            </Select>
            {periodo === 'personalizado' && (
              <>
                <Input type="date" className="w-40 bg-background" value={rascunho.inicio} onChange={(e) => setRascunho((r) => ({ ...r, inicio: e.target.value }))} title="Data inicial" />
                <span className="text-sm text-muted-foreground">até</span>
                <Input type="date" className="w-40 bg-background" value={rascunho.fim} onChange={(e) => setRascunho((r) => ({ ...r, fim: e.target.value }))} title="Data final" />
                <Button onClick={aplicarPersonalizado} disabled={loading}>Aplicar</Button>
              </>
            )}
            <Select value={agruparPor} onValueChange={setAgruparPor}>
              <SelectTrigger className="w-52 bg-background" title="Como agrupar as linhas da tabela"><SelectValue /></SelectTrigger>
              <SelectContent>
                {AGRUPAMENTOS_FLUXO.map((a) => <SelectItem key={a.valor} value={a.valor}>Agrupar por {a.rotulo.toLowerCase()}</SelectItem>)}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm px-2 cursor-pointer select-none" title="Provisões pendentes entram no previsto">
              <Checkbox checked={incluirProvisoes} onCheckedChange={(v) => setIncluirProvisoes(v === true)} />
              Incluir provisões
            </label>
            <Button variant="outline" onClick={() => navigate('/movimentacao-financeira')} className="gap-2">
              <ListTree className="h-4 w-4" /> Movimentações
            </Button>
            <Button variant="outline" onClick={() => navigate('/financeiro/fluxo-caixa/relatorios')} className="gap-2">
              <FileBarChart className="h-4 w-4" /> Relatórios
            </Button>
            <Button onClick={() => navigate('/movimentacao-financeira/nova')} className="gap-2">
              <Plus className="h-4 w-4" /> Nova Movimentação
            </Button>
          </div>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6 min-w-0"
      >
        <div className={`grid grid-cols-1 md:grid-cols-4 gap-4`}>
          {posicao?.caixa != null && (
            <Card className={posicao.limite && posicao.limite.excedido > 0 ? 'border-red-500/60' : posicao.limite && posicao.limite.usado > 0 ? 'border-amber-500/60' : ''}>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase font-bold">Disponível hoje (saldo + limite)</p>
                <h3 className={`text-xl font-mono font-bold ${posicao.disponivel < 0 ? 'text-red-600' : 'text-foreground'}`}>{formatCurrency(posicao.disponivel)}</h3>
                <p className="text-[11px] text-muted-foreground">Saldo nos bancos: {formatCurrency(posicao.caixa)}</p>
                {posicao.limite && (
                  <p className={`text-[11px] ${posicao.limite.excedido > 0 ? 'text-red-600' : posicao.limite.usado > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                    {posicao.limite.excedido > 0
                      ? `Passou do limite em ${formatCurrency(posicao.limite.excedido)}`
                      : posicao.limite.usado > 0
                        ? `Usando ${formatCurrency(posicao.limite.usado)} do limite de ${formatCurrency(posicao.limite.total)} · livre ${formatCurrency(posicao.limite.restante)}`
                        : `Limite de ${formatCurrency(posicao.limite.total)} sem uso`}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
          <Card className={posicao?.caixa != null ? 'md:col-span-2' : 'md:col-span-3'}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground uppercase font-bold mb-2">Previsto x realizado ({rotuloPeriodo})</p>
              <table className="w-full text-sm font-mono">
                <thead>
                  <tr className="text-[11px] text-muted-foreground uppercase">
                    <th className="text-left font-bold"></th>
                    <th className="text-right font-bold">Previsto</th>
                    <th className="text-right font-bold">Realizado até hoje</th>
                    <th className="text-right font-bold">Ainda falta</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-sans">Entradas (o que entrou)</td>
                    <td className="text-right">{formatCurrency(resumoPeriodo.entradas.previsto)}</td>
                    <td className="text-right text-emerald-600 font-bold">{formatCurrency(resumoPeriodo.entradas.realizado)}</td>
                    <td className="text-right text-muted-foreground">{formatCurrency(resumoPeriodo.entradas.falta)}</td>
                  </tr>
                  <tr>
                    <td className="font-sans">Saídas (o que pagou)</td>
                    <td className="text-right">{formatCurrency(-resumoPeriodo.saidas.previsto)}</td>
                    <td className="text-right text-red-600 font-bold">{formatCurrency(-resumoPeriodo.saidas.realizado)}</td>
                    <td className="text-right text-muted-foreground">{formatCurrency(-resumoPeriodo.saidas.falta)}</td>
                  </tr>
                  <tr className="border-t font-bold">
                    <td className="font-sans">Saldo</td>
                    <td className="text-right text-blue-600">{formatCurrency(resumoPeriodo.entradas.previsto - resumoPeriodo.saidas.previsto)}</td>
                    <td className="text-right">{formatCurrency(resumoPeriodo.entradas.realizado - resumoPeriodo.saidas.realizado)}</td>
                    <td className="text-right text-muted-foreground">{formatCurrency(resumoPeriodo.entradas.falta - resumoPeriodo.saidas.falta)}</td>
                  </tr>
                </tbody>
              </table>
              {posicao?.caixa != null && (
                <p className="text-xs text-muted-foreground mt-2">
                  Saldo no banco hoje {formatCurrency(posicao.caixa)} + ainda falta (entradas − saídas) = <span className="font-bold text-foreground">saldo projetado {formatCurrency(posicao.caixa + resumoPeriodo.entradas.falta - resumoPeriodo.saidas.falta)}</span>
                </p>
              )}
            </CardContent>
          </Card>
          <Card className={temVencidos ? 'border-red-500/50' : ''}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground uppercase font-bold">Vencidos em aberto</p>
              <h3 className="text-sm font-mono font-bold text-red-600">
                {vencidos ? `A pagar: ${vencidos.aPagar.qtd} · ${formatCurrency(vencidos.aPagar.valor)}` : '—'}
              </h3>
              <h3 className="text-sm font-mono font-bold text-amber-600">
                {vencidos ? `A receber: ${vencidos.aReceber.qtd} · ${formatCurrency(vencidos.aReceber.valor)}` : ''}
              </h3>
            </CardContent>
          </Card>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 border rounded-lg bg-background">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-2" />
            <p className="text-sm text-muted-foreground">Carregando fluxo de caixa...</p>
          </div>
        ) : (
          <Tabs defaultValue="tabela" className="w-full min-w-0">
            <TabsList className="grid w-full grid-cols-2 bg-muted">
              <TabsTrigger value="tabela">Tabela de Fluxo</TabsTrigger>
              <TabsTrigger value="graficos">Gráficos de Fluxo</TabsTrigger>
            </TabsList>
            <TabsContent value="tabela" className="mt-4">
              <FluxoCaixaTabela
                data={matrixData}
                rotuloLinha={AGRUPAMENTOS_FLUXO.find((a) => a.valor === agruparPor)?.coluna}
                onCellClick={handleCellClick}
              />
            </TabsContent>
            <TabsContent value="graficos" className="mt-4">
              <FluxoCaixaDashboardChart timeline={chartTimeline} />
            </TabsContent>
          </Tabs>
        )}
      </motion.div>

      <DrilldownModal
        isOpen={isDrilldownModalOpen}
        onClose={() => setIsDrilldownModalOpen(false)}
        items={drilldownItems}
        title={drilldownTitle}
      />
    </>
  );
}

export default FluxoCaixaDashboard;
