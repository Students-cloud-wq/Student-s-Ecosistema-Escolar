import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Maximum width class for modal card, defaults to 'max-w-2xl' */
  maxWidthClass?: string;
  /** Additional custom classes for inner card container */
  cardClassName?: string;
  /** Custom overlay backdrop classes */
  overlayClassName?: string;
  /** Dialog aria label */
  ariaLabel?: string;
  /** Whether clicking the backdrop closes the modal (default true) */
  closeOnBackdrop?: boolean;
}

// Global modal counter to guarantee scroll is restored accurately
let activeModalCount = 0;

export const ModalPortal: React.FC<ModalPortalProps> = ({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-2xl',
  cardClassName = '',
  overlayClassName = '',
  ariaLabel = 'Ventana emergente',
  closeOnBackdrop = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Lock body scroll while modal is active, and always cleanly restore on close
  useEffect(() => {
    if (!isOpen) return;

    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }

    activeModalCount++;
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className={`fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs overscroll-contain animate-modalOverlay ${overlayClassName}`}
      style={{ overscrollBehavior: 'contain' }}
      onClick={() => {
        if (closeOnBackdrop) {
          onClose();
        }
      }}
    >
      <div className="min-h-full flex items-start sm:items-center justify-center p-3 sm:p-4 md:p-6 text-center py-6 sm:py-8">
        <div
          className={`relative w-full ${maxWidthClass} bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col text-left m-auto max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3.5rem)] animate-modalCard ${cardClassName}`}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
