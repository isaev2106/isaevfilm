import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Lightbulb, Camera, Lock, Unlock, RotateCcw, ChevronLeft, ChevronRight, Plus, Copy, Trash2, Edit2, Check, Download, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toPng } from 'html-to-image';

// --- Logic Engine ---
const STANDARD_SCALE = [
  1.0, 1.1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.1, 2.4, 2.8, 3.0, 3.4, 4.0, 4.2, 4.8, 5.6, 6.0, 6.8, 8.0, 9.5, 11.0, 13.0, 16.0
];

const findNearest = (val: number) => {
  return STANDARD_SCALE.reduce((prev, curr) => 
    Math.abs(curr - val) < Math.abs(prev - val) ? curr : prev
  );
};

const calculateOffset = (base: number, stops: number) => {
  // stops is relative exposure in EV (e.g. -1 means 1 stop darker)
  // Light meter logic: lower light = lower T-stop reading
  // T_new = T_base * sqrt(2)^(stops)
  const raw = base * Math.pow(Math.pow(2, 0.5), stops);
  // Snap to standard scale as requested
  return findNearest(raw);
};

// --- Components ---

interface CustomRow {
  id: string;
  label: string;
  value: number;
  isNew?: boolean;
}

const ValueRow = ({ 
  label, 
  value, 
  isBase = false, 
  isLocked = false, 
  isCustom = false,
  autoFocus = false,
  onValueChange,
  onLabelChange,
  onDelete
}: { 
  label: string, 
  value: number, 
  isBase?: boolean,
  isLocked?: boolean,
  isCustom?: boolean,
  autoFocus?: boolean,
  onValueChange?: (val: number) => void,
  onLabelChange?: (newLabel: string) => void,
  onDelete?: () => void,
  key?: any
}) => {
  const [isEditingLabel, setIsEditingLabel] = useState(autoFocus);
  const [editedLabel, setEditedLabel] = useState(label);

  const handleStep = (direction: 'up' | 'down') => {
    if (!onValueChange) return;
    const currentIndex = STANDARD_SCALE.indexOf(findNearest(value));
    let nextIndex = currentIndex;
    if (direction === 'up') {
      nextIndex = Math.min(STANDARD_SCALE.length - 1, currentIndex + 1);
    } else {
      nextIndex = Math.max(0, currentIndex - 1);
    }
    onValueChange(STANDARD_SCALE[nextIndex]);
  };

  const handleLabelSave = () => {
    setIsEditingLabel(false);
    if (onLabelChange) onLabelChange(editedLabel);
  };

  return (
    <div className="flex justify-between items-center py-4 border-b border-white/[0.02] last:border-0 group/row">
      <div className="flex items-center gap-2 flex-1 min-w-0 mr-2">
        {isCustom && !isBase && onDelete && (
          <button 
            onClick={onDelete}
            className="opacity-0 group-hover/row:opacity-100 transition-opacity w-5 h-5 flex items-center justify-center text-zinc-700 hover:text-red-500 export-exclude"
          >
            <Trash2 size={12} />
          </button>
        )}
        
        {isCustom && !isBase && isEditingLabel ? (
          <input 
            autoFocus
            value={editedLabel}
            onChange={(e) => setEditedLabel(e.target.value)}
            onBlur={handleLabelSave}
            onKeyDown={(e) => e.key === 'Enter' && handleLabelSave()}
            className="bg-transparent border-b border-amber-600 text-[10px] font-bold uppercase tracking-[0.25em] text-amber-500 outline-none w-full"
          />
        ) : (
          <span 
            onClick={() => isCustom && !isBase && setIsEditingLabel(true)}
            className={`text-[10px] font-bold uppercase tracking-[0.25em] truncate ${isBase ? 'text-amber-600' : 'text-zinc-500'} ${isCustom && !isBase ? 'cursor-edit hover:text-amber-500 transition-colors' : ''}`}
          >
            {label}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {(isLocked || isCustom) && !isBase && (
          <button 
            onClick={() => handleStep('down')}
            className="w-6 h-6 rounded-full flex items-center justify-center bg-white/[0.05] text-zinc-400 hover:text-white transition-colors export-exclude"
          >
            <ChevronLeft size={14} />
          </button>
        )}
        <span className={`font-mono text-lg font-medium min-w-[3.5rem] text-right ${isBase ? 'text-amber-500' : 'text-white'}`}>
          T{value.toFixed(1)}
        </span>
        {(isLocked || isCustom) && !isBase && (
          <button 
            onClick={() => handleStep('up')}
            className="w-6 h-6 rounded-full flex items-center justify-center bg-white/[0.05] text-zinc-400 hover:text-white transition-colors export-exclude"
          >
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

const SchemeCard = ({ 
  id,
  title, 
  base, 
  fill, 
  bottomFill, 
  bkg, 
  back, 
  prac, 
  note, 
  icon: Icon,
  isCustom = false,
  rows = [],
  onDuplicate,
  onDelete,
  onUpdate
}: any) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [manualValues, setManualValues] = useState<Record<string, number>>({});
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(title);
  const [isExporting, setIsExporting] = useState(false);

  // Sync edited title with prop title
  useEffect(() => {
    setEditedTitle(title);
  }, [title]);

  // Reset manual values when base changes IF not locked (only for presets)
  useEffect(() => {
    if (!isLocked && !isCustom) {
      setManualValues({});
    }
  }, [base, isLocked, isCustom]);

  const getValue = (key: string, offset: number) => {
    if (isLocked && manualValues[key] !== undefined) {
      return manualValues[key];
    }
    return calculateOffset(base, offset);
  };

  const updateValue = (key: string, val: number) => {
    if (isCustom) {
      const updatedRows = rows.map((r: CustomRow) => r.id === key ? { ...r, value: val } : r);
      onUpdate(id, { rows: updatedRows });
    } else {
      setManualValues(prev => ({ ...prev, [key]: val }));
    }
  };

  const updateLabel = (rowId: string, newLabel: string) => {
    const updatedRows = rows.map((r: CustomRow) => r.id === rowId ? { ...r, label: newLabel } : r);
    onUpdate(id, { rows: updatedRows });
  };

  const deleteRow = (rowId: string) => {
    const updatedRows = rows.filter((r: CustomRow) => r.id !== rowId);
    onUpdate(id, { rows: updatedRows });
  };

  const addRow = () => {
    const newRow: CustomRow = {
      id: Date.now().toString(),
      label: "Новый пункт",
      value: base
    };
    onUpdate(id, { rows: [...rows, newRow] });
  };

  const handleReset = () => {
    if (isCustom) {
      const saved = localStorage.getItem(`scheme_initial_${id}`);
      if (saved) {
        onUpdate(id, { rows: JSON.parse(saved) });
      }
    } else {
      setIsLocked(false);
      setManualValues({});
    }
  };

  const handleDuplicate = () => {
    let currentRows: CustomRow[] = [];
    
    if (isCustom) {
      currentRows = rows;
    } else {
      // Convert preset to custom rows
      currentRows = [
        { id: 'fill', label: 'Заполняющий', value: getValue('fill', fill) },
        ...(bottomFill !== undefined ? [{ id: 'bottomFill', label: 'Нижнее заполнение', value: getValue('bottomFill', bottomFill) }] : []),
        { id: 'bkg', label: 'Фон', value: getValue('bkg', bkg) },
        { id: 'back', label: 'Контровой', value: getValue('back', back) },
        { id: 'prac', label: 'Практикал', value: getValue('prac', prac) }
      ];
    }

    onDuplicate({
      title: (isCustom ? editedTitle : title) + " (копия)",
      rows: currentRows,
      note
    });
  };

  const handleTitleSave = () => {
    setIsEditingTitle(false);
    if (editedTitle !== title) {
      onUpdate(id, { title: editedTitle });
    }
  };

  const handleExport = async () => {
    if (!cardRef.current) return;
    
    setIsExporting(true);
    try {
      // Small delay to ensure UI is ready and any hover states are cleared
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const dataUrl = await toPng(cardRef.current, {
        backgroundColor: '#111111',
        style: {
          borderRadius: '0' // Export with square corners for cleaner look if needed, or keep as is
        },
        filter: (node: HTMLElement) => {
          // Filter out buttons and interactive elements from the export
          const exclusionClasses = ['export-exclude'];
          return !exclusionClasses.some(cls => node.classList?.contains(cls));
        }
      });
      
      const link = document.createElement('a');
      link.download = `lighting-scheme-${editedTitle.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <motion.div 
      ref={cardRef}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`bg-[#111111] rounded-2xl p-8 border transition-colors duration-300 mb-6 ${isLocked ? 'border-amber-600/30' : 'border-white/[0.03]'}`}
    >
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={handleReset}
          className="w-10 h-10 -ml-3 flex items-center justify-center text-zinc-600 hover:text-white hover:bg-white/[0.05] rounded-full transition-all active:scale-90 export-exclude"
          title="Сброс"
        >
          <RotateCcw size={18} strokeWidth={1.5} />
        </button>

        <div className="flex flex-col items-center flex-1 px-2 min-w-0">
          <div className="inline-flex items-center gap-1.5 max-w-full">
            {!isCustom && Icon && (
              <Icon 
                size={10} 
                className={`shrink-0 ${isLocked ? 'text-amber-600' : 'text-zinc-700'}`} 
                strokeWidth={1.5} 
              />
            )}
            {isEditingTitle ? (
              <div className="flex items-center gap-1 export-exclude">
                <input 
                  autoFocus
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onBlur={handleTitleSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                  className="bg-transparent border-b border-amber-600 text-[11px] font-bold tracking-[0.3em] uppercase text-amber-500 outline-none text-center w-full max-w-[150px]"
                />
                <Check size={12} className="text-emerald-500" />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 group min-w-0">
                <h3 className={`text-[11px] font-bold tracking-[0.3em] uppercase truncate ${isLocked ? 'text-amber-500' : 'text-amber-600'}`}>
                  {isCustom ? editedTitle : title}
                </h3>
                {isCustom && (
                  <button onClick={() => setIsEditingTitle(true)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 export-exclude">
                    <Edit2 size={10} className="text-zinc-500" />
                  </button>
                )}
              </div>
            )}
          </div>
          {isCustom && <span className="text-[8px] text-zinc-700 uppercase tracking-widest font-bold mt-0.5">Пользовательская</span>}
        </div>

        <div className="flex items-center gap-2 export-exclude">
          <button 
            onClick={handleDuplicate}
            className="w-10 h-10 flex items-center justify-center text-zinc-600 hover:text-white hover:bg-white/[0.05] rounded-full transition-all active:scale-90"
            title="Дублировать"
          >
            <Copy size={18} strokeWidth={1.5} />
          </button>
          {isCustom && (
            <button 
              onClick={onDelete}
              className="w-10 h-10 flex items-center justify-center text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all active:scale-90"
              title="Удалить"
            >
              <Trash2 size={18} strokeWidth={1.5} />
            </button>
          )}
          {!isCustom && (
            <button 
              onClick={() => setIsLocked(!isLocked)}
              className={`w-10 h-10 -mr-3 flex items-center justify-center rounded-full transition-all active:scale-90 ${isLocked ? 'text-amber-500 bg-amber-500/10' : 'text-zinc-600 hover:text-white hover:bg-white/[0.05]'}`}
              title={isLocked ? "Разблокировать" : "Заблокировать"}
            >
              {isLocked ? <Lock size={18} strokeWidth={1.5} /> : <Unlock size={18} strokeWidth={1.5} />}
            </button>
          )}
        </div>
      </div>
      
      <div className="space-y-0 mb-8">
        <ValueRow 
          label="Ключевой свет" 
          value={isCustom ? (rows.find((r: any) => r.id === 'key')?.value || base) : (isLocked && manualValues.key !== undefined ? manualValues.key : base)} 
          isBase 
          isLocked={isLocked} 
          isCustom={isCustom}
          onValueChange={(v) => updateValue('key', v)} 
        />
        
        {isCustom ? (
          rows.filter((r: any) => r.id !== 'key').map((row: any) => (
            <ValueRow 
              key={row.id}
              label={row.label}
              value={row.value}
              isCustom={true}
              onValueChange={(v) => updateValue(row.id, v)}
              onLabelChange={(l) => updateLabel(row.id, l)}
              onDelete={() => deleteRow(row.id)}
            />
          ))
        ) : (
          <>
            <ValueRow label="Заполняющий" value={getValue('fill', fill)} isLocked={isLocked} onValueChange={(v) => updateValue('fill', v)} />
            {bottomFill !== undefined && (
              <ValueRow label="Нижнее заполнение" value={getValue('bottomFill', bottomFill)} isLocked={isLocked} onValueChange={(v) => updateValue('bottomFill', v)} />
            )}
            <ValueRow label="Фон" value={getValue('bkg', bkg)} isLocked={isLocked} onValueChange={(v) => updateValue('bkg', v)} />
            <ValueRow label="Контровой" value={getValue('back', back)} isLocked={isLocked} onValueChange={(v) => updateValue('back', v)} />
            <ValueRow label="Практикал" value={getValue('prac', prac)} isLocked={isLocked} onValueChange={(v) => updateValue('prac', v)} />
          </>
        )}
      </div>

      {isCustom && (
        <div className="space-y-3 mb-0 export-exclude">
          <button 
            onClick={addRow}
            className="w-full py-3 border border-dashed border-white/10 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 hover:text-amber-500 hover:border-amber-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Plus size={12} />
            Добавить пункт
          </button>
          <button 
            onClick={handleExport}
            disabled={isExporting}
            className={`w-full py-4 bg-amber-600/10 border border-amber-600/20 rounded-xl text-[10px] font-bold uppercase tracking-[0.3em] text-amber-500 hover:bg-amber-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isExporting ? (
              <RotateCcw size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            {isExporting ? 'Экспорт...' : 'Экспортировать как фото'}
          </button>
        </div>
      )}
      
      {!isCustom && (
        <p className="text-[11px] text-zinc-500 leading-relaxed font-normal">
          {note}
        </p>
      )}
    </motion.div>
  );
};

export default function App() {
  const [baseTStop, setBaseTStop] = useState(2.8);
  const [customSchemes, setCustomSchemes] = useState<any[]>([]);

  // Load custom schemes from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('custom_lighting_schemes');
    if (saved) {
      setCustomSchemes(JSON.parse(saved));
    }
  }, []);

  // Save custom schemes to localStorage
  useEffect(() => {
    localStorage.setItem('custom_lighting_schemes', JSON.stringify(customSchemes));
  }, [customSchemes]);

  const stepTStop = (direction: 'up' | 'down') => {
    const currentIndex = STANDARD_SCALE.indexOf(baseTStop);
    
    if (direction === 'up') {
      if (currentIndex < STANDARD_SCALE.length - 1) {
        setBaseTStop(STANDARD_SCALE[currentIndex + 1]);
      }
    } else {
      if (currentIndex > 0) {
        setBaseTStop(STANDARD_SCALE[currentIndex - 1]);
      }
    }
  };

  const addCustomScheme = (data?: any) => {
    const newScheme = {
      id: Date.now().toString(),
      title: "Без имени",
      rows: data?.rows || [
        { id: 'key', label: 'Ключевой свет', value: baseTStop },
        { id: 'fill', label: 'Заполняющий', value: calculateOffset(baseTStop, -2) },
        { id: 'bkg', label: 'Фон', value: calculateOffset(baseTStop, -1) },
        { id: 'back', label: 'Контровой', value: calculateOffset(baseTStop, 1) },
        { id: 'prac', label: 'Практикал', value: baseTStop }
      ],
      note: data?.note || "Пользовательская схема освещения.",
      isCustom: true
    };
    
    // Save initial state for reset
    localStorage.setItem(`scheme_initial_${newScheme.id}`, JSON.stringify(newScheme.rows));
    
    setCustomSchemes(prev => [newScheme, ...prev]);
    // Scroll to top of custom section
    setTimeout(() => {
      const customHeader = document.getElementById('custom-schemes-header');
      if (customHeader) {
        customHeader.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const deleteCustomScheme = (id: string) => {
    setCustomSchemes(prev => prev.filter(s => s.id !== id));
    localStorage.removeItem(`scheme_state_${id}`);
  };

  const updateCustomScheme = (id: string, updates: any) => {
    setCustomSchemes(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-amber-500/20 pb-20">
      {/* Header */}
      <header className="pt-28 pb-20 px-8 text-center">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-extralight tracking-[0.3em] text-white/90 uppercase leading-relaxed">
            Световая справка
          </h1>
        </div>
      </header>

      <main className="px-6 max-w-md mx-auto">
        {/* Main Control Section */}
        <section className="mb-12">
          <div className="bg-[#111111] rounded-[2.5rem] border border-white/[0.03] shadow-2xl overflow-hidden">
            <div className="p-10 flex flex-col items-center">
              <span className="text-[10px] font-bold text-zinc-600 tracking-[0.3em] uppercase mb-6">
                Рабочая T-диафрагма
              </span>
              
              <div className="flex flex-col items-center justify-center w-full">
                <div className="flex items-baseline gap-4 select-none mb-4">
                  <span className="text-4xl font-medium text-amber-600 font-mono">T</span>
                  <span className="text-[8rem] font-bold tracking-tighter leading-none text-white">
                    {baseTStop.toFixed(1)}
                  </span>
                </div>

                {/* Compact Stepper Control */}
                <div className="flex items-center gap-8 bg-white/[0.03] border border-white/[0.05] rounded-full px-6 py-3">
                  <button 
                    onClick={() => stepTStop('down')}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-all active:scale-90"
                  >
                    <span className="text-2xl font-light">−</span>
                  </button>
                  
                  <span className="text-xl font-mono font-bold text-zinc-300 min-w-[3rem] text-center">
                    {baseTStop.toFixed(1).replace('.', ',')}
                  </span>

                  <button 
                    onClick={() => stepTStop('up')}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-all active:scale-90"
                  >
                    <span className="text-2xl font-light">+</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Schemes */}
        <div className="space-y-6">
          <div className="flex items-center gap-8 mb-12">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-700 whitespace-nowrap">
              Схемы освещения
            </h2>
            <div className="w-full h-[1px] bg-white/[0.02]" />
          </div>

          <SchemeCard 
            id="preset_commercial"
            title="Мягкий коммерческий" 
            icon={Sun}
            base={baseTStop} 
            fill={-1} bkg={-1} back={1} prac={1} 
            note="Чистый, обволакивающий свет с мягкими тенями. Идеально для бьюти-съёмок или премиальной рекламы."
            onDuplicate={addCustomScheme}
          />
          <SchemeCard 
            id="preset_highkey"
            title="Высокий ключ" 
            icon={Lightbulb}
            base={baseTStop} 
            fill={-0.333} 
            bottomFill={-1}
            bkg={1} 
            back={0.333} 
            prac={0.333} 
            note="Светлая ровная схема для beauty, рекламы и глянца. Лицо мягко собрано спереди и снизу, тени сведены к минимуму."
            onDuplicate={addCustomScheme}
          />
          <SchemeCard 
            id="preset_dramatic"
            title="Драматичный" 
            icon={Moon}
            base={baseTStop} 
            fill={-2} bkg={-1} back={1} prac={2} 
            note="Высокий контраст. Глубокие тени на заполняющей стороне с яркими бликами для отделения объекта."
            onDuplicate={addCustomScheme}
          />
          <SchemeCard 
            id="preset_night"
            title="Ночной ключ" 
            icon={Moon}
            base={baseTStop} 
            fill={-2} bkg={-2} back={0.333} prac={1} 
            note="Контрастная схема для ночных сцен: лицо читается по ключу, заполнение сведено к минимуму, фон уходит ниже, контровой и practical помогают отделить персонажа."
            onDuplicate={addCustomScheme}
          />

          {/* Custom Schemes */}
          {customSchemes.length > 0 && (
            <div id="custom-schemes-header" className="flex items-center gap-8 mb-12 mt-16">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-700 whitespace-nowrap">
                Ваши схемы
              </h2>
              <div className="w-full h-[1px] bg-white/[0.02]" />
            </div>
          )}

          {customSchemes.map(scheme => (
            <SchemeCard 
              key={scheme.id}
              id={scheme.id}
              title={scheme.title}
              base={baseTStop}
              fill={scheme.offsets?.fill}
              bottomFill={scheme.offsets?.bottomFill}
              bkg={scheme.offsets?.bkg}
              back={scheme.offsets?.back}
              prac={scheme.offsets?.prac}
              note={scheme.note}
              isCustom={true}
              rows={scheme.rows}
              onDuplicate={addCustomScheme}
              onDelete={() => deleteCustomScheme(scheme.id)}
              onUpdate={updateCustomScheme}
            />
          ))}
        </div>

        {/* Footer Info */}
        <footer className="mt-24 pt-16 border-t border-white/[0.03]">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            <span className="text-[10px] font-bold text-zinc-500 tracking-[0.3em] uppercase">
              Техническая информация
            </span>
          </div>
          <p className="text-[11px] text-zinc-600 leading-relaxed font-normal max-w-[95%]">
            Инструмент рассчитывает уровни освещенности относительно базовой диафрагмы. 
            Используется стандартная логарифмическая шкала, где 1 полный стоп равен изменению экспозиции в 2 раза. 
            Используйте эти значения для настройки экспонометра падающего света.
          </p>
          <div className="mt-16 flex justify-start opacity-5">
            <Camera size={24} className="text-white" />
          </div>
        </footer>
      </main>
    </div>
  );
}
