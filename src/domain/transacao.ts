export type TipoTransacao = 'deposito' | 'transferencia' | 'saque' | 'pagamento';

export type CategoriaTransacao =
  | 'salario'
  | 'freelance'
  | 'moradia'
  | 'alimentacao'
  | 'transporte'
  | 'saude'
  | 'educacao'
  | 'lazer'
  | 'servicos'
  | 'transferencias'
  | 'outros';

export interface TransacaoAnexo {
  nome: string;
  mimeType: string;
  dataUrl: string;
}

export interface Transacao {
  id: string;
  usuarioId: string;
  tipo: TipoTransacao;
  valor: number;
  data: string;
  hora: string;
  descricao: string;
  categoria: CategoriaTransacao;
  anexo?: TransacaoAnexo | null;
}

export interface NovaTransacao {
  usuarioId: string;
  tipo: TipoTransacao;
  valor: number;
  data: string;
  hora: string;
  descricao: string;
  categoria: CategoriaTransacao;
  anexo?: TransacaoAnexo | null;
}

export interface FiltroTransacao {
  busca: string;
  tipo: string;
  categoria: string;
  dataInicio: string;
  dataFim: string;
  valorMin: number | null;
  valorMax: number | null;
}

export interface SaldoStrategy {
  aplicar(saldo: number, valor: number): number;
}

const soma: SaldoStrategy = {
  aplicar: (saldo, valor) => saldo + valor,
};

const subtrai: SaldoStrategy = {
  aplicar: (saldo, valor) => saldo - valor,
};

const ESTRATEGIAS: Record<TipoTransacao, SaldoStrategy> = {
  deposito: soma,
  transferencia: subtrai,
  saque: subtrai,
  pagamento: subtrai,
};

export function estrategiaDe(tipo: TipoTransacao): SaldoStrategy {
  return ESTRATEGIAS[tipo] ?? subtrai;
}

export function isEntrada(tipo: TipoTransacao): boolean {
  return estrategiaDe(tipo) === soma;
}

export function calcularSaldo(transacoes: Transacao[]): number {
  return transacoes.reduce((saldo, transacao) => estrategiaDe(transacao.tipo).aplicar(saldo, transacao.valor), 0);
}

export function normalizarTermoBusca(termo: string): string {
  return termo.trim().replace(/\s+/g, ' ');
}

function horaDe(item: Transacao): string {
  return item.hora || '00:00:00';
}

export function ordenarPorDataDesc(transacoes: Transacao[]): Transacao[] {
  return [...transacoes].sort((a, b) => {
    const byData = b.data.localeCompare(a.data);
    if (byData !== 0) return byData;
    return horaDe(b).localeCompare(horaDe(a));
  });
}

const CATEGORIA_KEYWORDS: { pattern: RegExp; categoria: CategoriaTransacao }[] = [
  { pattern: /sal[aá]rio|pagamento mensal|folha/i, categoria: 'salario' },
  { pattern: /freelance|freela|projeto|consultoria/i, categoria: 'freelance' },
  { pattern: /aluguel|condom[ií]nio|iptu|moradia|financiamento/i, categoria: 'moradia' },
  { pattern: /super(mercado)?|ifood|mercado|padaria|restaurante|almo[cç]o|jantar/i, categoria: 'alimentacao' },
  { pattern: /uber|99|gasolina|combust[ií]vel|estacionamento|metro|ônibus|onibus|passagem/i, categoria: 'transporte' },
  { pattern: /farm[aá]cia|plano de sa[uú]de|consulta|m[eé]dico|dentista/i, categoria: 'saude' },
  { pattern: /curso|faculdade|mensalidade|livro|escola/i, categoria: 'educacao' },
  { pattern: /cinema|netflix|spotify|viagem|show|lazer/i, categoria: 'lazer' },
  { pattern: /internet|luz|energia|água|agua|telefone|celular|assinatura/i, categoria: 'servicos' },
  { pattern: /pix|ted|transfer[eê]ncia|poupan[cç]a/i, categoria: 'transferencias' },
  { pattern: /saque|atm|caixa/i, categoria: 'outros' },
];

export function sugerirCategoria(descricao: string): CategoriaTransacao | null {
  const texto = descricao.trim();
  if (!texto) return null;

  const match = CATEGORIA_KEYWORDS.find(item => item.pattern.test(texto));
  return match?.categoria ?? null;
}

export function normalizarTransacao(transacao: Transacao): Transacao {
  return {
    ...transacao,
    hora: transacao.hora || '00:00:00',
    categoria: transacao.categoria ?? sugerirCategoria(transacao.descricao) ?? 'outros',
    anexo: transacao.anexo ?? null,
  };
}

export function filtrarTransacoes(items: Transacao[], filtros: FiltroTransacao): Transacao[] {
  const termo = normalizarTermoBusca(filtros.busca).toLowerCase();

  const filtradas = items.filter(item => {
    const matchBusca = !termo || item.descricao.toLowerCase().includes(termo);
    const matchTipo = !filtros.tipo || item.tipo === filtros.tipo;
    const matchCategoria = !filtros.categoria || item.categoria === filtros.categoria;
    const matchInicio = !filtros.dataInicio || item.data >= filtros.dataInicio;
    const matchFim = !filtros.dataFim || item.data <= filtros.dataFim;
    const matchMin = filtros.valorMin == null || item.valor >= filtros.valorMin;
    const matchMax = filtros.valorMax == null || item.valor <= filtros.valorMax;
    return matchBusca && matchTipo && matchCategoria && matchInicio && matchFim && matchMin && matchMax;
  });

  return ordenarPorDataDesc(filtradas);
}
