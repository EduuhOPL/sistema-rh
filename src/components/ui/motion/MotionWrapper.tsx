import React from 'react';
import { m, AnimatePresence, LazyMotion, domAnimation } from 'motion/react';

interface MotionContainerProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  stagger?: number;
}

export const MotionContainer: React.FC<MotionContainerProps> = ({
  children,
  className = '',
  delay = 0,
  stagger = 0.04,
}) => {
  return (
    <LazyMotion features={domAnimation}>
      <m.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: { opacity: 0 },
          show: {
            opacity: 1,
            transition: {
              staggerChildren: stagger,
              delayChildren: delay,
            },
          },
        }}
        className={className}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
};

interface MotionItemProps {
  children: React.ReactNode;
  className?: string;
}

export const MotionItem: React.FC<MotionItemProps> = ({ children, className = '' }) => {
  return (
    <m.div
      variants={{
        hidden: { opacity: 0, y: 6 },
        show: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.22,
            ease: [0.16, 1, 0.3, 1],
          },
        },
      }}
      className={className}
    >
      {children}
    </m.div>
  );
};

interface MotionCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  isInteractive?: boolean;
}

export const MotionCard: React.FC<MotionCardProps> = ({
  children,
  className = '',
  isInteractive = false,
  ...props
}) => {
  return (
    <m.div
      whileHover={isInteractive ? { y: -2, transition: { duration: 0.15 } } : undefined}
      whileTap={isInteractive ? { scale: 0.995 } : undefined}
      className={`bg-app-surface border border-line rounded-lg shadow-xs transition-shadow ${
        isInteractive ? 'hover:shadow-sm hover:border-line-strong cursor-pointer' : ''
      } ${className}`}
      {...(props as any)}
    >
      {children}
    </m.div>
  );
};

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
  tabKey?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  className = '',
  tabKey = 'page',
}) => {
  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence mode="wait">
        <m.div
          key={tabKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className={className}
        >
          {children}
        </m.div>
      </AnimatePresence>
    </LazyMotion>
  );
};
