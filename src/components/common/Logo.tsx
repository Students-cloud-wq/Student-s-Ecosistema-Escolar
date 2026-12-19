import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  variant?: 'solid' | 'badge';
}

export const OfficialLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => {
  return (
    <img
      src="/students-logo-square.png"
      alt="Student's Official Logo"
      className={`${className} object-contain`}
      referrerPolicy="no-referrer"
    />
  );
};

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '', variant = 'badge' }) => {
  const iconContainerSizes = {
    sm: 'w-8 h-8 p-0.5',
    md: 'w-10 h-10 p-1',
    lg: 'w-16 h-16 p-1.5',
    xl: 'w-20 h-20 p-2',
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Authentic Student's Logo Emblem - Always clear & crisp with white card background */}
      <div
        className={`${iconContainerSizes[size]} relative flex-shrink-0 flex items-center justify-center rounded-2xl bg-white shadow-md border border-slate-200/90 transition-all hover:scale-105 overflow-hidden`}
      >
        <img
          src="/students-logo-square.png"
          alt="Student's Logo"
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
        />
      </div>

      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold tracking-tight text-slate-900 [html[data-theme=dark]_&]:text-white text-lg sm:text-xl font-['Outfit']">
              student<span className="text-blue-600 [html[data-theme=dark]_&]:text-blue-400">'s</span>
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800">
              EDU
            </span>
          </div>
          <span className="text-[10px] tracking-tight font-medium text-slate-500 [html[data-theme=dark]_&]:text-slate-400 truncate max-w-[200px] sm:max-w-none">
            Donde el aprendizaje se convierte en éxito
          </span>
        </div>
      )}
    </div>
  );
};

