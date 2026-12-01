import { useMutation } from '@apollo/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import logoFull from '@/assets/logo-full.svg';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { LOGIN_MUTATION } from '@/graphql/operations';
import type { User } from '@/types/graphql';

const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido'),
  password: z.string().min(1, 'Informe sua senha'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [rememberMe, setRememberMe] = useState(false);

  const [loginMutation, { loading }] = useMutation<{
    login: { token: string; user: User };
  }>(LOGIN_MUTATION);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      const { data } = await loginMutation({
        variables: {
          input: {
            email: values.email.trim().toLowerCase(),
            password: values.password,
            rememberMe,
          },
        },
      });
      if (data?.login) {
        setSession(data.login.token, data.login.user, rememberMe);
        toast.success('Login realizado com sucesso!');
        navigate('/');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'E-mail ou senha inválidos';
      toast.error(message);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center px-4 py-10">
      <img src={logoFull} alt="Financy" className="h-8 w-auto mb-8" />

      <div className="w-full max-w-[448px] rounded-2xl border border-gray-200 bg-white p-8">
        <h1 className="text-xl font-bold text-gray-800 text-center">Fazer login</h1>
        <p className="text-sm text-gray-500 text-center mt-1 mb-6">
          Entre na sua conta para continuar
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex items-center justify-between gap-2 my-1">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 accent-brand-base cursor-pointer"
              />
              Lembrar-me
            </label>

            <button
              type="button"
              onClick={() =>
                toast.info(
                  'Recuperação de senha: entre em contato com o suporte para redefinir sua senha.',
                )
              }
              className="text-sm font-medium text-brand-base hover:underline cursor-pointer"
            >
              Recuperar senha
            </button>
          </div>

          <Button type="submit" variant="primary" loading={loading} className="w-full mt-1">
            Entrar
          </Button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px bg-gray-200 flex-1" />
          <span className="text-xs text-gray-500">ou</span>
          <div className="h-px bg-gray-200 flex-1" />
        </div>

        <p className="text-sm text-gray-600 text-center mb-4">
          Ainda não tem uma conta?
        </p>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => navigate('/cadastro')}
        >
          <UserPlus className="w-4 h-4" />
          Criar conta
        </Button>
      </div>
    </div>
  );
}
