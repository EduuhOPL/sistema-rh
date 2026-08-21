import React, { InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1 font-sans">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold text-ink-muted">
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 text-ink-faint pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            className={`w-full rounded border bg-app-surface text-xs text-ink placeholder-ink-faint transition-all focus:outline-none focus:ring-1 disabled:bg-app-raised disabled:text-ink-faint ${
              leftIcon ? 'pl-9' : 'pl-3'
            } ${rightIcon ? 'pr-9' : 'pr-3'} py-2 min-h-[38px] ${
              error
                ? 'border-crit focus:border-crit focus:ring-crit'
                : 'border-line focus:border-accent focus:ring-accent shadow-sm'
            } ${className}`}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-3 text-ink-faint pointer-events-none flex items-center">
              {rightIcon}
            </div>
          )}
        </div>

        {error ? (
          <span className="text-[11px] font-medium text-crit flex items-center gap-1">
            <svg className="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {error}
          </span>
        ) : helperText ? (
          <span className="text-[11px] text-ink-faint">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
