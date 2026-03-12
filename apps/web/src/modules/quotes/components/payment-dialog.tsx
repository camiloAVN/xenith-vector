'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { useRecordPayment } from '../hooks/use-invoices';

const PAYMENT_METHODS = [
  { value: 'BANK_TRANSFER', label: 'Transferencia Bancaria' },
  { value: 'CASH', label: 'Efectivo' },
  { value: 'CREDIT_CARD', label: 'Tarjeta de Crédito' },
  { value: 'DEBIT_CARD', label: 'Tarjeta de Débito' },
  { value: 'NEQUI', label: 'Nequi' },
  { value: 'DAVIPLATA', label: 'Daviplata' },
  { value: 'OTHER', label: 'Otro' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  invoiceId: string;
  pendingAmount: number;
}

export function PaymentDialog({ open, onClose, invoiceId, pendingAmount }: Props) {
  const [amount, setAmount] = useState(String(Math.round(pendingAmount)));
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [paidAt, setPaidAt] = useState(new Date().toISOString().split('T')[0]);
  const recordPayment = useRecordPayment(invoiceId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await recordPayment.mutateAsync({
      amount: parseFloat(amount),
      method,
      reference: reference || undefined,
      notes: notes || undefined,
      paidAt,
    });
    setAmount('');
    setMethod('BANK_TRANSFER');
    setReference('');
    setNotes('');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Registrar Pago">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label="Monto"
          type="number"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <FormField
          as="select"
          label="Método de pago"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </FormField>
        <FormField
          label="Referencia / Comprobante"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="# transferencia, recibo, etc."
        />
        <FormField
          label="Fecha de pago"
          type="date"
          required
          value={paidAt}
          onChange={(e) => setPaidAt(e.target.value)}
        />
        <FormField
          as="textarea"
          label="Notas"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={recordPayment.isPending}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {recordPayment.isPending ? 'Guardando...' : 'Registrar Pago'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
