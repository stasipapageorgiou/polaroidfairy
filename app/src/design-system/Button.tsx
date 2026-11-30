import type { ButtonHTMLAttributes } from 'react';
import './Button.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { destructive?: boolean };

function classes(base: string, destructive: boolean | undefined, className: string | undefined) {
  return ['btn', base, destructive ? 'btn--destructive' : '', className ?? ''].filter(Boolean).join(' ');
}

/** The main action on a screen. Labels start with a verb. */
export function PrimaryButton({ destructive, className, type = 'button', ...rest }: Props) {
  return <button type={type} className={classes('btn--primary', destructive, className)} {...rest} />;
}

export function SecondaryButton({ destructive, className, type = 'button', ...rest }: Props) {
  return <button type={type} className={classes('btn--secondary', destructive, className)} {...rest} />;
}
