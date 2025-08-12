import { Head, useForm } from '@inertiajs/react';
import { AuthTemplate } from '@/templates';

interface LoginProps {
    status?: string;
    canResetPassword?: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Log in" />
            
            <AuthTemplate
                title="Sign in to your account"
                status={status}
                fields={[
                    {
                        type: 'email',
                        name: 'email',
                        label: 'Email',
                        value: data.email,
                        autoComplete: 'username',
                        error: errors.email,
                        onChange: (value) => setData('email', value),
                    },
                    {
                        type: 'password',
                        name: 'password',
                        label: 'Password',
                        value: data.password,
                        autoComplete: 'current-password',
                        error: errors.password,
                        onChange: (value) => setData('password', value),
                    },
                    {
                        type: 'checkbox',
                        name: 'remember',
                        label: 'Remember me',
                        checked: data.remember,
                        onChange: (value) => setData('remember', value),
                    },
                ]}
                submitLabel="Log in"
                processing={processing}
                onSubmit={submit}
                showLogo={true}
            />
        </>
    );
}