import { useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button, CATEGORY_ICONS, Input, Modal } from '@/components/ui';
import {
  CATEGORIES_QUERY,
  CATEGORY_SUMMARY_QUERY,
  CREATE_CATEGORY_MUTATION,
  DASHBOARD_SUMMARY_QUERY,
  TRANSACTIONS_QUERY,
  UPDATE_CATEGORY_MUTATION,
} from '@/graphql/operations';
import { CATEGORY_COLORS } from '@/lib/colors';
import type { Category } from '@/types/graphql';

const categorySchema = z.object({
  title: z.string().trim().min(1, 'Informe o título da categoria'),
  description: z.string().optional(),
  icon: z.string().min(1, 'Selecione um ícone'),
  color: z.string().min(1, 'Selecione uma cor'),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export interface CategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
}

export function CategoryModal({
  open,
  onOpenChange,
  category,
}: CategoryModalProps) {
  const isEditing = Boolean(category);

  const [createCategory, { loading: creating }] = useMutation(CREATE_CATEGORY_MUTATION, {
    refetchQueries: [
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      DASHBOARD_SUMMARY_QUERY,
      TRANSACTIONS_QUERY,
    ],
  });

  const [updateCategory, { loading: updating }] = useMutation(UPDATE_CATEGORY_MUTATION, {
    refetchQueries: [
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      DASHBOARD_SUMMARY_QUERY,
      TRANSACTIONS_QUERY,
    ],
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      title: '',
      description: '',
      icon: CATEGORY_ICONS[0].name,
      color: CATEGORY_COLORS[0].key,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (category) {
      reset({
        title: category.title,
        description: category.description ?? '',
        icon: category.icon,
        color: category.color,
      });
    } else {
      reset({
        title: '',
        description: '',
        icon: CATEGORY_ICONS[0].name,
        color: CATEGORY_COLORS[0].key,
      });
    }
  }, [open, category, reset]);

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  async function onSubmit(values: CategoryFormValues) {
    const payload = {
      title: values.title.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      icon: values.icon,
      color: values.color,
    };

    try {
      if (isEditing && category) {
        await updateCategory({
          variables: { id: category.id, input: payload },
        });
        toast.success('Categoria atualizada com sucesso!');
      } else {
        await createCategory({
          variables: { input: payload },
        });
        toast.success('Categoria criada com sucesso!');
      }
      onOpenChange(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar categoria';
      toast.error(message);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Editar categoria' : 'Nova categoria'}
      description="Organize suas transações com categorias"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          label="Título"
          placeholder="Ex. Alimentação"
          error={errors.title?.message}
          {...register('title')}
        />

        <Input
          label="Descrição"
          placeholder="Descrição da categoria"
          helperText="Opcional"
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700">Ícone</span>
          <div className="grid grid-cols-8 gap-2">
            {CATEGORY_ICONS.map((item) => {
              const IconComp = item.component;
              const isSelected = selectedIcon === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  title={item.label}
                  onClick={() => setValue('icon', item.name)}
                  className={`h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-brand-base bg-gray-100 text-gray-800'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <IconComp className="w-[18px] h-[18px]" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700">Cor</span>
          <div className="grid grid-cols-7 gap-2">
            {CATEGORY_COLORS.map((colorToken) => {
              const isSelected = selectedColor === colorToken.key;
              return (
                <button
                  key={colorToken.key}
                  type="button"
                  title={colorToken.label}
                  onClick={() => setValue('color', colorToken.key)}
                  className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-brand-base bg-white'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span
                    style={{ backgroundColor: colorToken.base }}
                    className="block w-full h-5 rounded"
                  />
                </button>
              );
            })}
          </div>
        </div>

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
