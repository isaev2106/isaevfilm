import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Lightbulb, Camera, Lock, Unlock, RotateCcw, ChevronLeft, ChevronRight, Plus, Copy, Trash2, Edit2, Check } from 'lucide-react';
import { motion } from 'motion/react';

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

const ValueRow = ({ 
  label, 
  value, 
  isBase = false, 
  isLocked = false, 
  onValueChange 
}: { 
  label: string, 
  value: number, 
  isBase?: boolean,
  isLocked?: boolean,
  onValueChange?: (val: number) => void
}) => {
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

  return (
    <div className="flex justify-between items-center py-4 border-b border-white/[0.02] last:border-0">
      <span className={`text-[10px] font-bold uppercase tracking-[0.25em] ${isBase ? 'text-amber-600' : 'text-zinc-500'}`}>
        {label}
      </span>
      <div className="flex items-center gap-3">
        {isLocked && !isBase && (
          <button 
            onClick={() => handleStep('down')}
            className="w-6 h-6 rounded-full flex items-center justify-center bg-white/[0.05] text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft size={14} />
          </button>
        )}
        <span className={`font-mono text-lg font-medium min-w-[3rem] text-right ${isBase ? 'text-amber-500' : 'text-white'}`}>
          T{value.toFixed(1)}
        </span>
        {isLocked && !isBase && (
          <button 
            onClick={() => handleStep('up')}
            className="w-6 h-6 rounded-full flex items-center justify-center bg-white/[0.05] text-zinc-400 hover:text-white transition-colors"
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
  onDuplicate,
  onDelete,
  onUpdate
}: any) => {
  const [isLocked, setIsLocked] = useState(false);
  const [manualValues, setManualValues] = useState<Record<string, number>>({});
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(title);

  // Load persisted state for custom cards
  useEffect(() => {
    if (isCustom) {
      const saved = localStorage.getItem(`scheme_state_${id}`);
      if (saved) {
        const { locked, values } = JSON.parse(saved);
        setIsLocked(locked);
        setManualValues(values);
      }
    }
  }, [id, isCustom]);

  // Save state for custom cards
  useEffect(() => {
    if (isCustom) {
      localStorage.setItem(`scheme_state_${id}`, JSON.stringify({
        locked: isLocked,
        values: manualValues
      }));
    }
  }, [id, isLocked, manualValues, isCustom]);

  // Reset manual values when base changes IF not locked
  useEffect(() => {
    if (!isLocked) {
      setManualValues({});
    }
  }, [base, isLocked]);

  const getValue = (key: string, offset: number) => {
    if (isLocked && manualValues[key] !== undefined) {
      return manualValues[key];
    }
    return calculateOffset(base, offset);
  };

  const updateValue = (key: string, val: number) => {
    setManualValues(prev => ({ ...prev, [key]: val }));
  };

  const handleReset = () => {
    setIsLocked(false);
    setManualValues({});
  };

  const handleDuplicate = () => {
    const currentValues = {
      title: isCustom ? editedTitle : title,
      offsets: {
        fill,
        bottomFill,
        bkg,
        back,
        prac
      },
      note
    };
    onDuplicate(currentValues);
  };

  const handleTitleSave = () => {
    setIsEditingTitle(false);
    onUpdate(id, { title: editedTitle });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`bg-[#111111] rounded-2xl p-8 border transition-colors duration-300 mb-6 ${isLocked ? 'border-amber-600/30' : 'border-white/[0.03]'}`}
    >
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={handleReset}
          className="w-10 h-10 -ml-3 flex items-center justify-center text-zinc-600 hover:text-white hover:bg-white/[0.05] rounded-full transition-all active:scale-90"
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
              <div className="flex items-center gap-1">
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
                  <button onClick={() => setIsEditingTitle(true)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <Edit2 size={10} className="text-zinc-500" />
                  </button>
                )}
              </div>
            )}
          </div>
          {isCustom && <span className="text-[8px] text-zinc-700 uppercase tracking-widest font-bold mt-0.5">Пользовательская</span>}
        </div>

        <div className="flex items-center gap-2">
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
          <button 
            onClick={() => setIsLocked(!isLocked)}
            className={`w-10 h-10 -mr-3 flex items-center justify-center rounded-full transition-all active:scale-90 ${isLocked ? 'text-amber-500 bg-amber-500/10' : 'text-zinc-600 hover:text-white hover:bg-white/[0.05]'}`}
            title={isLocked ? "Разблокировать" : "Заблокировать"}
          >
            {isLocked ? <Lock size={18} strokeWidth={1.5} /> : <Unlock size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      
      <div className="space-y-0 mb-8">
        <ValueRow label="Ключевой свет" value={isLocked && manualValues.key !== undefined ? manualValues.key : base} isBase isLocked={isLocked} onValueChange={(v) => updateValue('key', v)} />
        <ValueRow label="Заполняющий" value={getValue('fill', fill)} isLocked={isLocked} onValueChange={(v) => updateValue('fill', v)} />
        {bottomFill !== undefined && (
          <ValueRow label="Нижнее заполнение" value={getValue('bottomFill', bottomFill)} isLocked={isLocked} onValueChange={(v) => updateValue('bottomFill', v)} />
        )}
        <ValueRow label="Фон" value={getValue('bkg', bkg)} isLocked={isLocked} onValueChange={(v) => updateValue('bkg', v)} />
        <ValueRow label="Контровой" value={getValue('back', back)} isLocked={isLocked} onValueChange={(v) => updateValue('back', v)} />
        <ValueRow label="Практикал" value={getValue('prac', prac)} isLocked={isLocked} onValueChange={(v) => updateValue('prac', v)} />
      </div>
      
      <p className="text-[11px] text-zinc-500 leading-relaxed font-normal">
        {note}
      </p>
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
      title: data?.title || "Новая схема",
      offsets: data?.offsets || {
        fill: -2,
        bottomFill: -3,
        bkg: -1,
        back: 1,
        prac: 0
      },
      note: data?.note || "Пользовательская схема освещения.",
      isCustom: true
    };
    setCustomSchemes(prev => [...prev, newScheme]);
    // Scroll to bottom after a short delay to allow rendering
    setTimeout(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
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
      <header className="pt-24 pb-12 px-8 text-center">
        <div className="max-w-md mx-auto">
          <span className="text-[10px] font-bold tracking-[0.5em] text-amber-600 uppercase mb-4 block">
            ШПАРГАЛКА ЭКСПОНОМЕТРА
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-white">Световая справка</h1>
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
          {customSchemes.map(scheme => (
            <SchemeCard 
              key={scheme.id}
              id={scheme.id}
              title={scheme.title}
              base={baseTStop}
              fill={scheme.offsets.fill}
              bottomFill={scheme.offsets.bottomFill}
              bkg={scheme.offsets.bkg}
              back={scheme.offsets.back}
              prac={scheme.offsets.prac}
              note={scheme.note}
              isCustom={true}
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

      {/* Floating Action Button */}
      <button 
        onClick={() => addCustomScheme()}
        className="fixed bottom-8 right-8 w-16 h-16 bg-amber-600 text-white rounded-full flex items-center justify-center shadow-[0_8px_24px_rgba(217,119,6,0.4)] hover:bg-amber-500 transition-all active:scale-90 z-50"
      >
        <Plus size={32} strokeWidth={2} />
      </button>
    </div>
  );
}
