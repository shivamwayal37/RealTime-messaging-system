import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

const Button = React.forwardRef(
  (
    {
      as: Component = 'button',
      variant = 'default',
      size = 'default',
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
    
    const variants = {
      default: 'bg-indigo-600 text-white hover:bg-indigo-700',
      primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
      secondary: 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
      danger: 'bg-red-600 text-white hover:bg-red-700',
      ghost: 'hover:bg-gray-100',
      link: 'text-indigo-600 hover:underline',
    };

    const sizes = {
      default: 'h-10 py-2 px-4',
      sm: 'h-9 px-3 rounded-md',
      lg: 'h-11 px-8 rounded-md',
    };

    const buttonClass = cn(
      baseStyles,
      variants[variant] || variants.default,
      sizes[size] || sizes.default,
      className
    );

    if (Component === 'button') {
      return (
        <button className={buttonClass} ref={ref} {...props}>
          {children}
        </button>
      );
    }

    if (Component === 'a') {
      return (
        <a className={buttonClass} ref={ref} {...props}>
          {children}
        </a>
      );
    }

    if (Component === Link) {
      return (
        <Link className={buttonClass} ref={ref} {...props}>
          {children}
        </Link>
      );
    }


    return (
      <Component className={buttonClass} ref={ref} {...props}>
        {children}
      </Component>
    );
  }
);

Button.displayName = 'Button';

export { Button };

export default Button;
