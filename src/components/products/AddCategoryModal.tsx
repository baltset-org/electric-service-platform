import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Icon from '@/components/ui/icon';
import { COLOR_SCHEMES } from '@/components/IconColorPicker';
import { ServiceContainer } from './types';

interface AddCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (category: Partial<ServiceContainer>) => void;
}

// Популярные иконки для категорий
const AVAILABLE_ICONS = [
  'Lightbulb', 'Zap', 'Plug', 'ToggleLeft', 'Radio', 
  'Lamp', 'Sun', 'Moon', 'Home', 'Building',
  'Wrench', 'Settings', 'Tool', 'Hammer', 'Package',
  'Box', 'Shield', 'Lock', 'Key', 'Cable', 'Fan',
  'Tv', 'Monitor', 'Smartphone', 'Wifi', 'Bluetooth',
  'Battery', 'BatteryCharging', 'Power', 'PowerOff', 'Cpu'
];

export default function AddCategoryModal({ open, onClose, onAdd }: AddCategoryModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('blue');
  const [selectedColumn, setSelectedColumn] = useState<'left' | 'right'>('left');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const currentColorScheme = COLOR_SCHEMES.find(c => c.id === selectedColor) || COLOR_SCHEMES[0];

  const handleSubmit = () => {
    if (!name.trim()) {
      alert('Введите название категории');
      return;
    }

    const newCategory: Partial<ServiceContainer> = {
      productName: name,
      productDescription: description,
      icon: selectedIcon || undefined,
      iconColor: selectedColor,
      column: selectedColumn,
      options: []
    };

    onAdd(newCategory);
    
    // Сбросить форму
    setName('');
    setDescription('');
    setSelectedIcon('');
    setSelectedColor('blue');
    setSelectedColumn('left');
    setShowIconPicker(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Добавить категорию</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Название */}
          <div>
            <Label>Название категории *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Установить розетку"
            />
          </div>

          {/* Описание */}
          <div>
            <Label>Описание</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание категории"
              rows={2}
            />
          </div>

          {/* Колонка */}
          <div>
            <Label className="mb-3 block">Расположение</Label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={selectedColumn === 'left' ? 'default' : 'outline'}
                onClick={() => setSelectedColumn('left')}
                className="flex-1"
              >
                <Icon name="ArrowLeft" size={16} className="mr-2" />
                Левая колонка
              </Button>
              <Button
                type="button"
                variant={selectedColumn === 'right' ? 'default' : 'outline'}
                onClick={() => setSelectedColumn('right')}
                className="flex-1"
              >
                <Icon name="ArrowRight" size={16} className="mr-2" />
                Правая колонка
              </Button>
            </div>
          </div>

          {/* Иконка */}
          <div>
            <Label className="mb-3 block">Иконка (необязательно)</Label>
            
            {/* Кнопка выбора/удаления иконки */}
            <div className="flex items-center gap-3 mb-3">
              {selectedIcon ? (
                <>
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${currentColorScheme.bg} flex items-center justify-center`}>
                    <Icon name={selectedIcon} size={24} className={currentColorScheme.icon} />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowIconPicker(!showIconPicker)}
                    className="flex-1"
                  >
                    Изменить иконку
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSelectedIcon('');
                      setShowIconPicker(false);
                    }}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Icon name="Trash2" size={16} />
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowIconPicker(!showIconPicker)}
                  className="w-full"
                >
                  <Icon name="Plus" size={16} className="mr-2" />
                  Добавить иконку
                </Button>
              )}
            </div>

            {/* Выбор иконки */}
            {showIconPicker && (
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <Label className="mb-3 block text-xs text-gray-600">Выберите иконку</Label>
                <div className="grid grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                  {AVAILABLE_ICONS.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => {
                        setSelectedIcon(icon);
                        setShowIconPicker(false);
                      }}
                      className={`h-10 rounded border-2 transition-all hover:scale-105 flex items-center justify-center ${
                        selectedIcon === icon 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon name={icon} size={20} className="text-gray-700" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Цвет */}
          <div>
            <Label className="mb-3 block">Цвет иконки</Label>
            <div className="grid grid-cols-4 gap-2">
              {COLOR_SCHEMES.map(scheme => (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => setSelectedColor(scheme.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg border-2 transition-all hover:scale-105 ${
                    selectedColor === scheme.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full ${scheme.sample}`} />
                  <span className="text-xs font-medium flex-1 text-left">{scheme.name}</span>
                  {selectedColor === scheme.id && (
                    <Icon name="Check" size={14} className="text-blue-600" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Кнопки */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              onClick={handleSubmit}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              Добавить категорию
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Отмена
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
