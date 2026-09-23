import React, { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { ContactErrors, ContactValues, EMPLOYEE_RANGES, validateContact } from '../../lib/contact/validateContact';

const EMPTY: ContactValues = { name: '', email: '', phone: '', company: '', employeesRange: '', message: '', consent: false };

const FIELD =
  'w-full rounded-[6px] border border-nav-line bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-nav-group ' +
  'transition-colors duration-150 focus:border-white focus:outline-none';
const LABEL = 'mb-1.5 block text-xs text-nav-text';

/** Le a mensagem real devolvida pela Edge Function (o SDK so mostra um texto generico). */
async function readError(error: any): Promise<string> {
  try {
    const payload = await error?.context?.json?.();
    if (payload?.error) return payload.error;
  } catch {
    /* usa o texto padrao */
  }
  return 'Não foi possível enviar agora. Tente novamente em instantes.';
}

export const ContactForm: React.FC = () => {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [website, setWebsite] = useState(''); // campo-isca: humanos nao veem nem preenchem
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [serverError, setServerError] = useState<string | null>(null);

  const set = <K extends keyof ContactValues>(key: K, value: ContactValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateContact(values);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0) return;

    setStatus('sending');
    const { data, error } = await supabase.functions.invoke('public-contact', {
      body: {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        company: values.company.trim(),
        employees_range: values.employeesRange,
        message: values.message.trim(),
        consent: values.consent,
        website,
      },
    });

    if (error || !data?.success) {
      setServerError(error ? await readError(error) : data?.error || 'Não foi possível enviar agora.');
      setStatus('idle');
      return;
    }
    setValues(EMPTY);
    setStatus('sent');
  };

  if (status === 'sent') {
    return (
      <div role="status" className="rounded-2xl border border-nav-line p-8">
        <p className="font-mono text-xs text-emerald-400">● enviado</p>
        <h3 className="mt-3 text-2xl text-white">Recebemos o seu contato.</h3>
        <p className="mt-2 text-nav-text">Vamos retornar por e-mail ou telefone em breve.</p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="mt-6 rounded-[6px] border border-nav-line px-4 py-2 text-sm text-white transition-colors duration-150 hover:border-white"
        >
          Enviar outro contato
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-nav-line p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className={LABEL}>Seu nome</label>
          <input id="c-name" className={FIELD} value={values.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
          {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="c-email" className={LABEL}>E-mail</label>
          <input id="c-email" type="email" className={FIELD} value={values.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
          {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="c-phone" className={LABEL}>Telefone (opcional)</label>
          <input id="c-phone" className={FIELD} value={values.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
          {errors.phone && <p className="mt-1 text-xs text-rose-300">{errors.phone}</p>}
        </div>
        <div>
          <label htmlFor="c-company" className={LABEL}>Empresa</label>
          <input id="c-company" className={FIELD} value={values.company} onChange={(e) => set('company', e.target.value)} autoComplete="organization" />
          {errors.company && <p className="mt-1 text-xs text-rose-300">{errors.company}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="c-range" className={LABEL}>Quantos colaboradores?</label>
        <select id="c-range" className={`${FIELD} bg-nav-bg`} value={values.employeesRange} onChange={(e) => set('employeesRange', e.target.value)}>
          <option value="">Selecione</option>
          {EMPLOYEE_RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {errors.employeesRange && <p className="mt-1 text-xs text-rose-300">{errors.employeesRange}</p>}
      </div>

      <div>
        <label htmlFor="c-message" className={LABEL}>Mensagem (opcional)</label>
        <textarea id="c-message" rows={4} className={FIELD} value={values.message} onChange={(e) => set('message', e.target.value)} />
        {errors.message && <p className="mt-1 text-xs text-rose-300">{errors.message}</p>}
      </div>

      {/* campo-isca contra robos */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Site<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm text-nav-text">
        <input
          type="checkbox"
          checked={values.consent}
          onChange={(e) => set('consent', e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-nav-line accent-blue-500"
        />
        <span>
          Concordo em ser contatado(a) por e-mail ou telefone sobre o Grid RH. Usaremos estes dados apenas para retornar o contato,
          conforme a <a href="/politica-de-privacidade" className="underline hover:text-white" target="_blank" rel="noreferrer">Política de Privacidade</a>.
        </span>
      </label>
      {errors.consent && <p className="text-xs text-rose-300">{errors.consent}</p>}

      {serverError && <p role="alert" className="rounded-[6px] border border-rose-400/30 p-3 text-sm text-rose-300">{serverError}</p>}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="rounded-[6px] border border-nav-line px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:border-white disabled:opacity-50"
      >
        {status === 'sending' ? 'Enviando…' : 'Falar com a gente'}
      </button>
    </form>
  );
};
