import type { CategoriaTransacao, TipoTransacao } from '@/domain/transacao';

export type {
  CategoriaTransacao,
  FiltroTransacao,
  NovaTransacao,
  TipoTransacao,
  Transacao,
  TransacaoAnexo,
} from '@/domain/transacao';
export {
  calcularSaldo,
  estrategiaDe,
  filtrarTransacoes,
  isEntrada,
  normalizarTermoBusca,
  normalizarTransacao,
  ordenarPorDataDesc,
  sugerirCategoria,
} from '@/domain/transacao';

export function agoraLocal() {
  const n = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return {
    data: `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`,
    hora: `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`,
  };
}

export const TIPOS_TRANSACAO: { value: TipoTransacao; label: string }[] = [
  { value: 'deposito', label: 'Depósito' },
  { value: 'transferencia', label: 'Transferência' },
  { value: 'saque', label: 'Saque' },
  { value: 'pagamento', label: 'Pagamento' },
];

export const TIPO_LABELS: Record<TipoTransacao, string> = {
  deposito: 'Depósito',
  transferencia: 'Transferência',
  saque: 'Saque',
  pagamento: 'Pagamento',
};

export const CATEGORIAS_TRANSACAO: { value: CategoriaTransacao; label: string }[] = [
  { value: 'salario', label: 'Salário' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'moradia', label: 'Moradia' },
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'transporte', label: 'Transporte' },
  { value: 'saude', label: 'Saúde' },
  { value: 'educacao', label: 'Educação' },
  { value: 'lazer', label: 'Lazer' },
  { value: 'servicos', label: 'Serviços' },
  { value: 'transferencias', label: 'Transferências' },
  { value: 'outros', label: 'Outros' },
];

export const CATEGORIA_LABELS: Record<CategoriaTransacao, string> = {
  salario: 'Salário',
  freelance: 'Freelance',
  moradia: 'Moradia',
  alimentacao: 'Alimentação',
  transporte: 'Transporte',
  saude: 'Saúde',
  educacao: 'Educação',
  lazer: 'Lazer',
  servicos: 'Serviços',
  transferencias: 'Transferências',
  outros: 'Outros',
};
