import { useMutation } from '@apollo/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LogIn, Mail, User as UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import logoFull from '@/assets/logo-full.svg';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { REGISTER_MUTATION } from '@/graphql/operations';
import type { User } from '@/types/graphql';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo'),
  email: z.string().trim().email('Informe um e-mail válido'),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const [registerMutation, { loading }] = useMutation<{
    register: { token: string; user: User };
  }>(REGISTER_MUTATION);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      const { data } = await registerMutation({
        variables: {
          input: {
            name: values.name.trim(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
          },
        },
      });
      if (data?.register) {
        setSession(data.register.token, data.register.user, true);
        toast.success('Conta criada com sucesso!');
        navigate('/');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao criar conta';
      toast.error(message);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center px-4 py-10">
      <img src={logoFull} alt="Financy" className="h-8 w-auto mb-8" />

      <div className="w-full max-w-[448px] rounded-2xl border border-gray-200 bg-white p-8">
        <h1 className="text-xl font-bold text-gray-800 text-center">Criar conta</h1>
        <p className="text-sm text-gray-500 text-center mt-1 mb-6">
          Comece a controlar suas finanças ainda hoje
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Nome completo"
            icon={UserIcon}
            placeholder="Seu nome completo"
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="E-mail"
            type="email"
            icon={Mail}
            placeholder="mail@exemplo.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Senha"
            icon={Lock}
            isPassword
            placeholder="Digite sua senha"
            autoComplete="new-password"
            helperText="A senha deve ter no mínimo 8 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" variant="primary" loading={loading} className="w-full mt-1">
            Cadastrar
          </Button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px bg-gray-200 flex-1" />
          <span className="text-xs text-gray-500">ou</span>
          <div className="h-px bg-gray-200 flex-1" />
        </div>

        <p className="text-sm text-gray-600 text-center mb-4">Já tem uma conta?</p>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => navigate('/')}
        >
          <LogIn className="w-4 h-4" />
          Fazer login
        </Button>
      </div>
    </div>
  );
}
