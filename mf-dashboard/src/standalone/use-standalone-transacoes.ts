import { useState } from 'react';

import { seedTransacoes, type Transacao } from '@/data/transacoes';

export function useStandaloneTransacoes() {
  const [transacoes] = useState<Transacao[]>(seedTransacoes);
  return { transacoes };
}
