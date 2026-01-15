import { useState, useRef, useEffect } from 'react';
import Icon from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

const ADMIN_TELEGRAM = 't.me/konigelectric';

// SEO-страницы для поиска (только существующие страницы)
const SEO_PAGES = [
  { title: 'О компании', url: '/about', keywords: ['о компании', 'о нас', 'about', 'информация'] },
  { title: 'Калькулятор', url: '/calculator', keywords: ['калькулятор', 'расчет', 'рассчитать', 'цена'] },
  { title: 'Портфолио', url: '/portfolio', keywords: ['портфолио', 'работы', 'примеры', 'фото'] },
  { title: 'Контакты', url: '/contact', keywords: ['контакты', 'связь', 'телефон', 'адрес'] },
  { title: 'Главная', url: '/electrical', keywords: ['главная', 'home', 'услуги', 'электрик'] },
  { title: 'Каталог услуг', url: '/products', keywords: ['каталог', 'прайс', 'цены', 'стоимость', 'услуги'] },
];

interface SeoPage {
  title: string;
  url: string;
  keywords: string[];
}

interface SearchFieldProps {
  onFilter?: (query: string) => void;
  onSearchStateChange?: (isOpen: boolean) => void;
  filteredOptions?: Array<{
    id: string;
    name: string;
    containerName: string;
    enabled: boolean;
    quantity?: number;
    price?: number;
    onToggle: () => void;
    onQuantityChange?: (delta: number) => void;
  }>;
}

export default function SearchField({ onFilter, onSearchStateChange, filteredOptions = [] }: SearchFieldProps) {
  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [matchedSeoPages, setMatchedSeoPages] = useState<SeoPage[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Подсчёт выбранных услуг
  const selectedCount = filteredOptions.filter(opt => opt.enabled).length;
  const totalSelectedQuantity = filteredOptions.reduce((sum, opt) => 
    sum + (opt.enabled ? (opt.quantity || 1) : 0), 0
  );

  const handleSearch = (value: string) => {
    setQuery(value);
    onFilter?.(value);
    const shouldShow = value.trim().length > 0;
    setShowResults(shouldShow);
    onSearchStateChange?.(shouldShow);
    
    // Поиск по SEO-страницам
    if (value.trim().length > 2) {
      const searchLower = value.toLowerCase();
      const matched = SEO_PAGES.filter(page => 
        page.title.toLowerCase().includes(searchLower) ||
        page.keywords.some(keyword => keyword.includes(searchLower) || searchLower.includes(keyword))
      ).slice(0, 3); // Максимум 3 страницы
      setMatchedSeoPages(matched);
    } else {
      setMatchedSeoPages([]);
    }
  };

  const handleClickOutside = (e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setShowResults(false);
      onSearchStateChange?.(false);
    }
  };

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative" ref={containerRef}>
      {/* Поисковая строка */}
      <div className="relative">
        <Icon 
          name="Search" 
          size={18} 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => {
            if (query.trim()) {
              setShowResults(true);
              onSearchStateChange?.(true);
            }
          }}
          placeholder="Поиск услуг..."
          className="w-full pl-10 pr-10 py-3 border-2 border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white shadow-sm text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onFilter?.('');
              setShowResults(false);
              onSearchStateChange?.(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <Icon name="X" size={16} />
          </button>
        )}
      </div>

      {/* Найденные услуги и кнопка Telegram НАД полем ввода */}
      {showResults && query.trim() && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-lg shadow-xl border-2 border-blue-100 p-3 sm:p-4 md:p-5 max-h-[600px] overflow-y-auto">
          {/* Найденные услуги с чекбоксами В ПРИОРИТЕТЕ */}
          {filteredOptions.length > 0 && (
            <div className="mb-3">
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2 md:mb-3">Найденные услуги:</p>
              <div className="space-y-2 md:space-y-3 max-h-64 overflow-y-auto scrollbar-hide">
                {filteredOptions.map(option => (
                  <div
                    key={option.id}
                    className="flex items-center gap-2 md:gap-3 p-2 md:p-3 hover:bg-blue-50 rounded-md transition-colors"
                  >
                    <Checkbox
                      id={option.id}
                      checked={option.enabled}
                      onCheckedChange={option.onToggle}
                      className="mt-0.5 flex-shrink-0 md:w-5 md:h-5"
                    />
                    <div 
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={option.onToggle}
                    >
                      <div className="text-sm md:text-base lg:text-lg font-medium text-gray-800 leading-snug">{option.name}</div>
                      <div className="text-xs md:text-sm text-gray-500 mt-0.5">{option.containerName}</div>
                      {option.price && (
                        <div className="text-xs md:text-sm lg:text-base font-semibold text-green-600 mt-1">{option.price.toLocaleString('ru-RU')} ₽</div>
                      )}
                    </div>
                    {option.enabled && option.onQuantityChange && (
                      <div className="flex items-center gap-1 md:gap-2 flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            option.onQuantityChange?.(-1);
                          }}
                          className="w-7 h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 flex items-center justify-center rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold transition-colors"
                        >
                          <Icon name="Minus" size={14} className="md:!w-4 md:!h-4" />
                        </button>
                        <span className="w-8 md:w-10 text-center text-sm md:text-base font-semibold text-gray-800">
                          {option.quantity || 1}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            option.onQuantityChange?.(1);
                          }}
                          className="w-7 h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 flex items-center justify-center rounded bg-blue-600 hover:bg-blue-700 text-white font-bold transition-colors"
                        >
                          <Icon name="Plus" size={14} className="md:!w-4 md:!h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* SEO страницы если есть совпадения */}
          {matchedSeoPages.length > 0 && (
            <div className={filteredOptions.length > 0 ? "mt-3 pt-3 border-t border-gray-200" : ""}>
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2 md:mb-3">📄 Полезные страницы:</p>
              <div className="space-y-2 md:space-y-3">
                {matchedSeoPages.map(page => (
                  <a
                    key={page.url}
                    href={page.url}
                    className="flex items-center gap-2 md:gap-3 p-2 md:p-3 hover:bg-blue-50 rounded-md transition-colors group"
                  >
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:from-blue-200 group-hover:to-indigo-200 transition-colors">
                      <Icon name="FileText" size={16} className="text-blue-600 md:!w-5 md:!h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm md:text-base lg:text-lg font-medium text-gray-800 group-hover:text-blue-600 transition-colors leading-snug">{page.title}</div>
                      <div className="text-xs md:text-sm text-gray-500 mt-0.5 truncate">{page.url}</div>
                    </div>
                    <Icon name="ExternalLink" size={14} className="text-gray-400 group-hover:text-blue-600 transition-colors flex-shrink-0 md:!w-4 md:!h-4" />
                  </a>
                ))}
              </div>
            </div>
          )}
          
          {/* Кнопка "Продолжить" если есть выбранные услуги */}
          {selectedCount > 0 && (
            <Button
              onClick={() => {
                // Переход к корзине/оформлению
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                setShowResults(false);
                onSearchStateChange?.(false);
              }}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold shadow-md hover:shadow-lg transition-all mt-3 h-10 md:h-12 text-sm md:text-base"
            >
              <Icon name="ShoppingCart" size={16} className="mr-2 md:!w-5 md:!h-5" />
              Продолжить ({totalSelectedQuantity})
            </Button>
          )}
          
          {/* Кнопка Telegram если ничего не найдено */}
          {filteredOptions.length === 0 && matchedSeoPages.length === 0 && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <p className="text-sm md:text-base text-gray-600 mb-3 text-center">Не нашли нужную услугу?</p>
              <a
                href={`https://${ADMIN_TELEGRAM}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full px-4 py-3 md:py-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg text-sm md:text-base font-medium transition-all shadow-md hover:shadow-lg"
              >
                <Icon name="MessageCircle" size={18} className="md:!w-5 md:!h-5" />
                Написать в Telegram
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
