import React from 'react';
import { FileDown } from 'lucide-react';

interface ExportButtonProps {
  onClick: () => void;
  lang?: 'en' | 'de';
  className?: string;
  id?: string;
}

export default function ExportButton({ onClick, lang = 'en', className = '', id }: ExportButtonProps) {
  return (
    <button
      id={id || "export-for-er-btn"}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`w-full min-h-[56px] bg-white border-2 border-[#2F4F4F] hover:bg-[#2F4F4F]/5 active:scale-[0.98] text-[#2F4F4F] rounded-2xl flex items-center justify-center gap-3 px-6 transition-all duration-200 cursor-pointer text-sm font-bold uppercase tracking-wider font-sans select-none shadow-xs ${className}`}
    >
      <FileDown size={20} className="text-[#2F4F4F] flex-shrink-0" />
      <span>
        {lang === 'en' ? 'Export for ER or doctor visit' : 'Export für Notaufnahme / Arztbesuch'}
      </span>
    </button>
  );
}
