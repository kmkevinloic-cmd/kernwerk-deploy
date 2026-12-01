import { useState } from 'react';
import { useMutation } from '@apollo/client';
import { useNavigate, Link } from 'react-router-dom';
import { LOGIN, REGISTER } from '../lib/queries';

export function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', teamName: '' });
  const [error, setError] = useState('');

  const [login, { loading: loginLoading }] = useMutation(LOGIN);
  const [register, { loading: registerLoading }] = useMutation(REGISTER);
  const loading = loginLoading || registerLoading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        const { data } = await login({ variables: { input: { email: form.email, password: form.password } } });
        localStorage.setItem('kw_token', data.login.token);
      } else {
        const { data } = await register({ variables: { input: { name: form.name, email: form.email, password: form.password, teamName: form.teamName } } });
        localStorage.setItem('kw_token', data.register.token);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
    }
  }

  return (
    <div className="min-h-screen bg-stone-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <span
            className="inline-flex w-10 h-10 rounded-lg items-center justify-center text-sm font-bold mb-3"
            style={{ background: '#1a1a1a', color: '#C4711A', border: '1px solid #C4711A44' }}
          >
            4K
          </span>
          <div className="text-lg font-semibold text-stone-100">Kernwerk Deploy</div>
          <div className="text-sm text-stone-500 mt-1">
            {mode === 'login' ? 'Sign in to your team' : 'Create your team'}
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <>
              <Field label="Your name" type="text" value={form.name}
                onChange={v => setForm(f => ({ ...f, name: v }))} />
              <Field label="Team name" type="text" value={form.teamName}
                onChange={v => setForm(f => ({ ...f, teamName: v }))} />
            </>
          )}
          <Field label="Email" type="email" value={form.email}
            onChange={v => setForm(f => ({ ...f, email: v }))} />
          <Field label="Password" type="password" value={form.password}
            onChange={v => setForm(f => ({ ...f, password: v }))} />

          {error && (
            <p className="text-sm text-red-400 bg-red-950/50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-medium text-stone-950 transition-opacity disabled:opacity-50"
            style={{ background: '#C4711A' }}
          >
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-stone-500">
          {mode === 'login' ? (
            <>No account? <button onClick={() => setMode('register')} className="text-stone-300 hover:text-stone-100">Create one</button></>
          ) : (
            <>Have an account? <button onClick={() => setMode('login')} className="text-stone-300 hover:text-stone-100">Sign in</button></>
          )}
        </p>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange }: {
  label: string; type: string; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-stone-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        required
        className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 text-sm placeholder-stone-600 focus:outline-none focus:border-stone-500 transition-colors"
      />
    </div>
  );
}
