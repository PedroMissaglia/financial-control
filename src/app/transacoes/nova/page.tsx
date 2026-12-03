import dynamic from 'next/dynamic';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const TransacaoForm = dynamic(() => import('@/components/transacao-form').then(mod => mod.TransacaoForm), {
  loading: () => <p className="text-muted-foreground text-sm">Carregando formulário...</p>,
});

export default function NovaTransacaoPage() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle>Nova transação</CardTitle>
          <CardDescription>Preencha os dados para registrar uma nova movimentação</CardDescription>
        </CardHeader>
        <CardContent>
          <TransacaoForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
