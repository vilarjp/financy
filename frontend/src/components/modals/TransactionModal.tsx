import { useEffect } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleArrowDown, CircleArrowUp } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button, Input, Modal, Select } from '@/components/ui';
import {
  AVAILABLE_PERIODS_QUERY,
  CATEGORIES_QUERY,
  CATEGORY_SUMMARY_QUERY,
  CREATE_TRANSACTION_MUTATION,
  DASHBOARD_SUMMARY_QUERY,
  TRANSACTIONS_QUERY,
  UPDATE_TRANSACTION_MUTATION,
} from '@/graphql/operations';
import {
  formatCurrencyInputFromDigits,
  parseCurrencyInputToFloat,
  toInputDate,
} from '@/lib/format';
import type { Category, Transaction } from '@/types/graphql';

const transactionSchema = z.object({
  type: z.enum(['EXPENSE', 'INCOME']),
  description: z.string().trim().min(1, 'Informe a descrição'),
  date: z.string().min(1, 'Selecione a data'),
  amountFormatted: z.string().refine((val) => parseCurrencyInputToFloat(val) > 0, {
    message: 'Informe um valor maior que zero',
  }),
  categoryId: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

export interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction?: Transaction | null;
}

export function TransactionModal({
  open,
  onOpenChange,
  transaction,
}: TransactionModalProps) {
  const isEditing = Boolean(transaction);

  const { data: categoriesData } = useQuery<{ categories: Category[] }>(CATEGORIES_QUERY, {
    skip: !open,
  });

  const [createTransaction, { loading: creating }] = useMutation(CREATE_TRANSACTION_MUTATION, {
    refetchQueries: [
      DASHBOARD_SUMMARY_QUERY,
      TRANSACTIONS_QUERY,
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      AVAILABLE_PERIODS_QUERY,
    ],
  });

  const [updateTransaction, { loading: updating }] = useMutation(UPDATE_TRANSACTION_MUTATION, {
    refetchQueries: [
      DASHBOARD_SUMMARY_QUERY,
      TRANSACTIONS_QUERY,
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      AVAILABLE_PERIODS_QUERY,
    ],
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'EXPENSE',
      description: '',
      date: toInputDate(),
      amountFormatted: '0,00',
      categoryId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      const cents = Math.round(transaction.amount * 100);
      reset({
        type: transaction.type,
        description: transaction.description,
        date: toInputDate(transaction.date),
        amountFormatted: formatCurrencyInputFromDigits(String(cents)),
        categoryId: transaction.categoryId ?? '',
      });
    } else {
      reset({
        type: 'EXPENSE',
        description: '',
        date: toInputDate(),
        amountFormatted: '0,00',
        categoryId: '',
      });
    }
  }, [open, transaction, reset]);

  const currentType = watch('type');
  const categories = categoriesData?.categories ?? [];
  const categoryOptions = [
    { value: '', label: 'Sem categoria' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.title })),
  ];

  async function onSubmit(values: TransactionFormValues) {
    const amount = parseCurrencyInputToFloat(values.amountFormatted);
    const payload = {
      description: values.description.trim(),
      type: values.type,
      amount,
      date: values.date,
      categoryId: values.categoryId ? values.categoryId : null,
    };

    try {
      if (isEditing && transaction) {
        await updateTransaction({
          variables: { id: transaction.id, input: payload },
        });
        toast.success('Transação atualizada com sucesso!');
      } else {
        await createTransaction({
          variables: { input: payload },
        });
        toast.success('Transação criada com sucesso!');
      }
      onOpenChange(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar transação';
      toast.error(message);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Editar transação' : 'Nova transação'}
      description="Registre sua despesa ou receita"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div className="rounded-xl border border-gray-200 p-1 grid grid-cols-2 gap-1 bg-white">
          <button
            type="button"
            onClick={() => setValue('type', 'EXPENSE')}
            className={`h-10 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors cursor-pointer ${
              currentType === 'EXPENSE'
                ? 'border border-danger bg-white text-gray-800 font-medium'
                : 'border border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <CircleArrowDown
              className={`w-4 h-4 ${
                currentType === 'EXPENSE' ? 'text-danger' : 'text-gray-400'
              }`}
            />
            Despesa
          </button>

          <button
            type="button"
            onClick={() => setValue('type', 'INCOME')}
            className={`h-10 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors cursor-pointer ${
              currentType === 'INCOME'
                ? 'border border-success bg-white text-gray-800 font-medium'
                : 'border border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <CircleArrowUp
              className={`w-4 h-4 ${
                currentType === 'INCOME' ? 'text-success' : 'text-gray-400'
              }`}
            />
            Receita
          </button>
        </div>

        <Input
          label="Descrição"
          placeholder="Ex. Almoço no restaurante"
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Data"
            type="date"
            error={errors.date?.message}
            {...register('date')}
          />

          <Controller
            control={control}
            name="amountFormatted"
            render={({ field }) => (
              <Input
                label="Valor"
                prefixText="R$"
                inputMode="numeric"
                value={field.value}
                onChange={(e) => {
                  field.onChange(formatCurrencyInputFromDigits(e.target.value));
                }}
                error={errors.amountFormatted?.message}
              />
            )}
          />
        </div>

        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <Select
              label="Categoria"
              placeholder="Selecione"
              value={field.value ?? ''}
              onChange={field.onChange}
              options={categoryOptions}
            />
          )}
        />

        <Button
          type="submit"
          variant="primary"
          loading={creating || updating}
          className="w-full mt-2"
        >
          Salvar
        </Button>
      </form>
    </Modal>
  );
}
