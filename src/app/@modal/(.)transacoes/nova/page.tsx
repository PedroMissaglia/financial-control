import dynamic from 'next/dynamic';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';

const TransacaoModalForm = dynamic(
  () => import('@/components/transacao-modal-form').then(mod => mod.TransacaoModalForm),
  { loading: () => <p className="text-muted-foreground text-sm">Carregando formulário...</p> },
);

export default function ModalNovaTransacaoPage() {
  return (
    <Modal title="Nova transação">
      <Card className="border-0 shadow-none">
        <CardHeader>
          <CardTitle>Nova transação</CardTitle>
          <CardDescription>Preencha os dados para registrar uma nova movimentação</CardDescription>
        </CardHeader>
        <CardContent>
          <TransacaoModalForm mode="create" />
        </CardContent>
      </Card>
    </Modal>
  );
}
