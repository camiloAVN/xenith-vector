import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface BaseProps {
  label: string;
  error?: string;
  required?: boolean;
}

type InputProps = BaseProps & InputHTMLAttributes<HTMLInputElement> & { as?: 'input' };
type SelectProps = BaseProps & SelectHTMLAttributes<HTMLSelectElement> & { as: 'select'; children: React.ReactNode };
type TextareaProps = BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { as: 'textarea' };

type FormFieldProps = InputProps | SelectProps | TextareaProps;

const inputClass =
  'mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none transition-colors focus:border-indigo-500/50 focus:bg-white/8';

export function FormField(props: FormFieldProps) {
  const { label, error, required, as = 'input', ...rest } = props;

  return (
    <div>
      <label className="block text-xs font-medium text-slate-400">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>
      {as === 'select' ? (
        <select {...(rest as SelectHTMLAttributes<HTMLSelectElement>)} className={`${inputClass} bg-slate-800`}>
          {(props as SelectProps).children}
        </select>
      ) : as === 'textarea' ? (
        <textarea
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
          rows={(rest as TextareaHTMLAttributes<HTMLTextAreaElement>).rows ?? 3}
          className={inputClass}
        />
      ) : (
        <input {...(rest as InputHTMLAttributes<HTMLInputElement>)} className={inputClass} />
      )}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
