import React from 'react';
import { X, Sparkles, History, Scroll, Ruler } from 'lucide-react';
import { motion } from 'motion/react';
import { PorcelainWare } from '../types';

interface DetailPopupProps {
  ware: PorcelainWare | null;
  onClose: () => void;
}

export default function DetailPopup({ ware, onClose }: DetailPopupProps) {
  if (!ware) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      {/* Click outside to close */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white/80 backdrop-blur-xl border border-white/40 shadow-[0_20px_50px_rgba(47,62,57,0.15)] flex flex-col max-h-[90vh]"
      >
        {/* Aesthetic Celadon Header band */}
        <div 
          className="h-2 w-full" 
          style={{ backgroundColor: ware.color }}
        />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-[#f4f7f6] hover:bg-[#5f8776]/15 text-gray-500 hover:text-[#5f8776] cursor-pointer transition-all z-10 border border-slate-200/20"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Content Body */}
        <div className="p-8 md:p-10 overflow-y-auto flex flex-col gap-6">
          
          {/* Porcelain Titles */}
          <div className="flex flex-col gap-1.5 border-b border-[#5f8776]/10 pb-5">
            <span className="text-[10px] font-sans font-semibold tracking-[0.2em] text-[#5f8776] uppercase">
              {ware.kiln} · 名窑传世
            </span>
            <h2 className="text-2xl md:text-3xl font-sans font-medium text-[#2f3e39] tracking-tight">
              {ware.name}
            </h2>
            <span className="text-sm font-sans font-medium text-[#5f8776]/80 tracking-widest mt-0.5">
              {ware.chineseName}
            </span>
          </div>

          {/* Quick Specifications (Bento-style items) */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="flex items-center gap-3 bg-[#f4f7f6]/60 rounded-xl p-3 border border-[#5f8776]/5">
              <Scroll className="w-4 h-4 text-[#5f8776] shrink-0" />
              <div className="flex flex-col">
                <span className="text-[9px] font-sans text-gray-400 tracking-wider uppercase">DYNASTY · 年代</span>
                <span className="text-xs font-sans text-gray-700 font-medium leading-tight">{ware.year}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-[#f4f7f6]/60 rounded-xl p-3 border border-[#5f8776]/5">
              <Ruler className="w-4 h-4 text-[#5f8776] shrink-0" />
              <div className="flex flex-col">
                <span className="text-[9px] font-sans text-gray-400 tracking-wider uppercase">DIMENSIONS · 规格</span>
                <span className="text-xs font-sans text-gray-700 font-medium leading-tight">{ware.dimensions}</span>
              </div>
            </div>
          </div>

          {/* Description Block */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-sans font-bold tracking-widest text-[#2f3e39] uppercase flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#5f8776]" /> AESTHETIC HIGHLIGHTS · 瓷作赏析
            </h4>
            <p className="text-sm font-sans text-gray-600 leading-relaxed text-justify">
              {ware.description}
            </p>
          </div>

          {/* History Significance Block */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-sans font-bold tracking-widest text-[#2f3e39] uppercase flex items-center gap-2">
              <History className="w-3.5 h-3.5 text-[#5f8776]" /> CULTURAL HERITAGE · 历史渊源
            </h4>
            <p className="text-sm font-sans text-gray-600 leading-relaxed text-justify">
              {ware.historicalSignificance}
            </p>
          </div>

          {/* AI Innovative Interpretation Block */}
          <div className="bg-[#5f8776]/8 border border-[#5f8776]/20 rounded-2xl p-5 md:p-6 flex flex-col gap-2.5 shadow-sm">
            <div className="flex items-center gap-2 text-[#2f3e39]">
              <Sparkles className="w-4.5 h-4.5 text-[#5f8776] fill-[#5f8776]/15" />
              <h4 className="text-xs font-sans font-bold tracking-widest uppercase">
                AI DIGITAL TRANSFORMATION · 智绘非遗
              </h4>
            </div>
            <p className="text-xs font-sans text-gray-700 leading-relaxed text-justify">
              {ware.aiInterpretation}
            </p>
          </div>

        </div>

        {/* Elegant Footer with soft label */}
        <div className="px-8 py-4 bg-[#f4f7f6]/40 border-t border-[#5f8776]/5 flex justify-between items-center text-[10px] font-sans text-gray-400">
          <span>SONG DYNASTY MINIMALISM · 极致简约</span>
          <span>INTELLIGENT INNOVATIVE EXHIBIT</span>
        </div>
      </motion.div>
    </div>
  );
}
