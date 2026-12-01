import { useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut, Mail, User as UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Avatar, Button, Input } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { UPDATE_PROFILE_MUTATION } from '@/graphql/operations';
import type { User } from '@/types/graphql';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();

  const [updateProfile, { loading }] = useMutation<{ updateProfile: User }>(
    UPDATE_PROFILE_MUTATION,
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
    },
  });

  useEffect(() => {
    if (user?.name) {
      reset({ name: user.name });
    }
  }, [user?.name, reset]);

  async function onSubmit(values: ProfileFormValues) {
    try {
      const { data } = await updateProfile({
        variables: {
          input: { name: values.name.trim() },
        },
      });
      if (data?.updateProfile) {
        updateUser(data.updateProfile);
        toast.success('Perfil atualizado com sucesso!');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao atualizar perfil';
      toast.error(message);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="py-4 flex justify-center">
      <div className="w-full max-w-[448px] rounded-2xl border border-gray-200 bg-white p-8">
        <div className="flex flex-col items-center text-center">
          <Avatar name={user?.name} size="lg" />
          <h1 className="text-lg font-semibold text-gray-800 mt-4">
            {user?.name ?? ''}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{user?.email ?? ''}</p>
        </div>

        <div className="h-px bg-gray-200 my-6" />

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Nome completo"
            icon={UserIcon}
            placeholder="Seu nome completo"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="E-mail"
            icon={Mail}
            value={user?.email ?? ''}
            disabled
            readOnly
            helperText="O e-mail não pode ser alterado"
          />

          <Button type="submit" variant="primary" loading={loading} className="w-full mt-2">
            Salvar alterações
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="w-full"
          >
            <LogOut className="w-4 h-4 text-danger" />
            Sair da conta
          </Button>
        </form>
      </div>
    </div>
  );
}
