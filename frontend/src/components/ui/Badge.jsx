import { cn } from '../../lib/utils';

/**
 * A customizable badge component for displaying status, tags, or labels
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - The content of the badge
 * @param {'default'|'secondary'|'destructive'|'outline'|'success'} [props.variant='default'] - The variant of the badge
 * @param {string} [props.className] - Additional CSS classes
 * @returns {JSX.Element} A badge component
 */
const Badge = ({
  children,
  variant = 'default',
  className,
  ...props
}) => {
  const variantClasses = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/80',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'text-foreground border border-border',
    success: 'bg-green-500 text-white hover:bg-green-600',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        variantClasses[variant] || variantClasses.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export { Badge };

export default Badge;
