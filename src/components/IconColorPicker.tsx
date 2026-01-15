import { useState } from 'react';
import Icon from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface IconColorPickerProps {
  selectedIcon: string;
  selectedColor: string;
  onIconChange: (icon: string) => void;
  onColorChange: (color: string) => void;
}

// Популярные иконки для категорий
const AVAILABLE_ICONS = [
  'Lightbulb', 'Zap', 'Plug', 'ToggleLeft', 'Radio', 
  'Lamp', 'Sun', 'Moon', 'Home', 'Building',
  'Wrench', 'Settings', 'Tool', 'Hammer', 'Package',
  'Box', 'Shield', 'Lock', 'Key', 'Cable'
];

// Цветовые схемы
const COLOR_SCHEMES = [
  { 
    id: 'amber', 
    name: 'Янтарный',
    bg: 'from-amber-100 to-orange-100',
    icon: 'text-amber-600',
    sample: 'bg-gradient-to-br from-amber-100 to-orange-100'
  },
  { 
    id: 'blue', 
    name: 'Синий',
    bg: 'from-blue-100 to-cyan-100',
    icon: 'text-blue-600',
    sample: 'bg-gradient-to-br from-blue-100 to-cyan-100'
  },
  { 
    id: 'green', 
    name: 'Зелёный',
    bg: 'from-green-100 to-emerald-100',
    icon: 'text-green-600',
    sample: 'bg-gradient-to-br from-green-100 to-emerald-100'
  },
  { 
    id: 'purple', 
    name: 'Фиолетовый',
    bg: 'from-purple-100 to-pink-100',
    icon: 'text-purple-600',
    sample: 'bg-gradient-to-br from-purple-100 to-pink-100'
  },
  { 
    id: 'red', 
    name: 'Красный',
    bg: 'from-red-100 to-pink-100',
    icon: 'text-red-600',
    sample: 'bg-gradient-to-br from-red-100 to-pink-100'
  },
  { 
    id: 'pink', 
    name: 'Розовый',
    bg: 'from-pink-100 to-rose-100',
    icon: 'text-pink-600',
    sample: 'bg-gradient-to-br from-pink-100 to-rose-100'
  },
  { 
    id: 'indigo', 
    name: 'Индиго',
    bg: 'from-indigo-100 to-blue-100',
    icon: 'text-indigo-600',
    sample: 'bg-gradient-to-br from-indigo-100 to-blue-100'
  },
  { 
    id: 'teal', 
    name: 'Бирюзовый',
    bg: 'from-teal-100 to-cyan-100',
    icon: 'text-teal-600',
    sample: 'bg-gradient-to-br from-teal-100 to-cyan-100'
  }
];

export default function IconColorPicker({
  selectedIcon,
  selectedColor,
  onIconChange,
  onColorChange
}: IconColorPickerProps) {
  const currentColorScheme = COLOR_SCHEMES.find(c => c.id === selectedColor) || COLOR_SCHEMES[0];

  return (
    <div className="space-y-6">
      {/* Предпросмотр */}
      <div className="flex items-center justify-center p-6 bg-gray-50 rounded-lg">
        <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${currentColorScheme.bg} flex items-center justify-center shadow-lg`}>
          <Icon name={selectedIcon} size={32} className={currentColorScheme.icon} />
        </div>
      </div>

      {/* Выбор иконки */}
      <div>
        <Label className="mb-3 block">Выберите иконку</Label>
        <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-2 bg-gray-50 rounded-lg">
          {AVAILABLE_ICONS.map(icon => (
            <Button
              key={icon}
              type="button"
              variant={selectedIcon === icon ? "default" : "outline"}
              size="sm"
              onClick={() => onIconChange(icon)}
              className="h-12 w-full"
            >
              <Icon name={icon} size={20} />
            </Button>
          ))}
        </div>
      </div>

      {/* Выбор цвета */}
      <div>
        <Label className="mb-3 block">Выберите цвет</Label>
        <div className="grid grid-cols-4 gap-3">
          {COLOR_SCHEMES.map(scheme => (
            <button
              key={scheme.id}
              type="button"
              onClick={() => onColorChange(scheme.id)}
              className={`relative p-3 rounded-lg border-2 transition-all hover:scale-105 ${
                selectedColor === scheme.id ? 'border-blue-500 shadow-lg' : 'border-gray-200'
              }`}
            >
              <div className={`w-full h-12 rounded ${scheme.sample} mb-2`} />
              <p className="text-xs font-medium text-center">{scheme.name}</p>
              {selectedColor === scheme.id && (
                <div className="absolute top-1 right-1">
                  <Icon name="Check" size={16} className="text-blue-600" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Экспорт для использования в других компонентах
export { COLOR_SCHEMES };
