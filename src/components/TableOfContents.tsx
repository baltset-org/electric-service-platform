import { useEffect, useState } from 'react';
import Icon from './ui/icon';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
}

/**
 * Компонент автоматического оглавления (Содержание)
 * Извлекает H2 и H3 заголовки из HTML и создаёт навигацию
 */
const TableOfContents = ({ content }: TableOfContentsProps) => {
  const [tocItems, setTocItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    // Парсим HTML и извлекаем заголовки
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');
    const headings = doc.querySelectorAll('h2, h3');

    const items: TocItem[] = [];
    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.substring(1));
      const text = heading.textContent || '';
      
      // Создаём ID для якоря (или берём существующий)
      let id = heading.id || `heading-${index}`;
      
      // Если ID нет, генерируем из текста
      if (!heading.id) {
        id = text
          .toLowerCase()
          .replace(/[^\wа-яё\s-]/gi, '')
          .replace(/\s+/g, '-')
          .substring(0, 50);
      }

      heading.id = id; // Устанавливаем ID в элемент
      
      items.push({ id, text, level });
    });

    setTocItems(items);

    // Intersection Observer для подсветки активного пункта
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-20% 0px -35% 0px',
        threshold: 0
      }
    );

    // Наблюдаем за всеми заголовками
    document.querySelectorAll('h2, h3').forEach((heading) => {
      observer.observe(heading);
    });

    return () => {
      observer.disconnect();
    };
  }, [content]);

  const handleClick = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (tocItems.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-50 rounded-3xl border-0 shadow-sm p-8 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 uppercase tracking-wide">
        БЫСТРЫЕ ССЫЛКИ
      </h2>
      
      <nav className="space-y-1">
        {tocItems.map((item, index) => (
          <button
            key={item.id}
            onClick={() => handleClick(item.id)}
            className={`
              w-full text-left py-2.5 px-4 rounded-lg transition-all flex items-center gap-3
              ${item.level === 2 ? 'text-base font-medium' : 'text-sm ml-6'}
              ${
                activeId === item.id
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }
            `}
          >
            <Icon 
              name="ChevronRight" 
              size={16} 
              className={`flex-shrink-0 transition-transform ${
                activeId === item.id ? 'text-blue-600' : 'text-gray-400'
              }`}
            />
            <span className="flex-1">{item.text}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default TableOfContents;
