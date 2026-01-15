import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RoomType, ROOM_DEFAULTS, ROOM_LABELS } from '@/types/electrical';
import { useState } from 'react';
import Icon from '@/components/ui/icon';

interface SurveyDialogProps {
  open: boolean;
  onClose: () => void;
  onAddToCart?: (switchCount: number, outletCount: number) => void;
}

export default function SurveyDialog({ open, onClose, onAddToCart }: SurveyDialogProps) {
  const [selectedRoom, setSelectedRoom] = useState<RoomType | ''>('');
  const [switchCount, setSwitchCount] = useState<number>(0);
  const [outletCount, setOutletCount] = useState<number>(0);
  
  const defaults = selectedRoom ? ROOM_DEFAULTS[selectedRoom as RoomType] : null;
  
  // Расчёт экспресс-оценки: 1000 руб/точка (выключатель или розетка)
  const totalPoints = switchCount + outletCount;
  const expressEstimate = totalPoints * 1000;
  
  // Автозаполнение при выборе типа помещения
  const handleRoomSelect = (room: RoomType | '') => {
    setSelectedRoom(room);
    if (room && ROOM_DEFAULTS[room as RoomType]) {
      const def = ROOM_DEFAULTS[room as RoomType];
      setSwitchCount(def.switches);
      setOutletCount(def.outlets);
    } else {
      setSwitchCount(0);
      setOutletCount(0);
    }
  };

  const handleAddToCart = () => {
    if (onAddToCart && (switchCount > 0 || outletCount > 0)) {
      onAddToCart(switchCount, outletCount);
      onClose();
    }
  };

  // Функция для увеличения/уменьшения значения
  const increment = (type: 'switch' | 'outlet') => {
    if (type === 'switch') {
      setSwitchCount(prev => prev + 1);
    } else {
      setOutletCount(prev => prev + 1);
    }
  };

  const decrement = (type: 'switch' | 'outlet') => {
    if (type === 'switch') {
      setSwitchCount(prev => Math.max(0, prev - 1));
    } else {
      setOutletCount(prev => Math.max(0, prev - 1));
    }
  };

  const estimatedCable = totalPoints > 0 ? totalPoints * 7 : 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Экспресс-оценка для квартиры</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block text-gray-700">
              Выберите тип объекта
            </label>
            <select
              value={selectedRoom}
              onChange={(e) => handleRoomSelect(e.target.value as RoomType | '')}
              className="w-full p-3 border-2 border-blue-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            >
              <option value="">-- Выберите тип помещения --</option>
              {Object.entries(ROOM_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {/* Показываем контейнер только после выбора типа помещения */}
          {selectedRoom && (
            <Card className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <div className="space-y-4">
                {/* Выключатели - расположены друг под другом */}
                <div className="space-y-2">
                  <Label htmlFor="switches" className="text-sm font-medium text-gray-700 block">
                    Количество выключателей
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="switches"
                      type="number"
                      min="0"
                      value={switchCount || ''}
                      onChange={(e) => setSwitchCount(Math.max(0, parseInt(e.target.value) || 0))}
                      placeholder="0"
                      className="flex-1"
                    />
                    {/* Кнопки для накликивания справа */}
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => decrement('switch')}
                        className="h-10 w-10 p-0"
                      >
                        <Icon name="Minus" size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => increment('switch')}
                        className="h-10 w-10 p-0"
                      >
                        <Icon name="Plus" size={16} />
                      </Button>
                    </div>
                  </div>
                  {defaults && (
                    <p className="text-xs text-blue-600">
                      Среднее: {defaults.switches}
                    </p>
                  )}
                </div>

                {/* Розетки - расположены друг под другом */}
                <div className="space-y-2">
                  <Label htmlFor="outlets" className="text-sm font-medium text-gray-700 block">
                    Количество розеток
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="outlets"
                      type="number"
                      min="0"
                      value={outletCount || ''}
                      onChange={(e) => setOutletCount(Math.max(0, parseInt(e.target.value) || 0))}
                      placeholder="0"
                      className="flex-1"
                    />
                    {/* Кнопки для накликивания справа */}
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => decrement('outlet')}
                        className="h-10 w-10 p-0"
                      >
                        <Icon name="Minus" size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => increment('outlet')}
                        className="h-10 w-10 p-0"
                      >
                        <Icon name="Plus" size={16} />
                      </Button>
                    </div>
                  </div>
                  {defaults && (
                    <p className="text-xs text-blue-600">
                      Среднее: {defaults.outlets}
                    </p>
                  )}
                </div>

                {totalPoints > 0 && (
                  <div className="mt-4 p-4 bg-white rounded-lg border-2 border-green-200 shadow-sm">
                    <div className="text-center">
                      <p className="text-sm text-gray-600 mb-2">Экспресс-оценка:</p>
                      <div className="text-3xl font-bold text-green-600 mb-1">
                        {expressEstimate.toLocaleString('ru-RU')} ₽
                      </div>
                      <p className="text-xs text-gray-500">
                        {totalPoints} точек × 1000 ₽/точка
                      </p>
                    </div>
                  </div>
                )}

                {/* Обновленный текст с информацией о кабеле */}
                {totalPoints > 0 && (
                  <p className="text-xs text-blue-700 mt-2">
                    * {totalPoints} точек — это примерно {estimatedCable} метров кабеля, с учетом ТВ и Интернета. В стоимость входит штробление и высверливание отверстий, без учёта установки чистовых розеток и выключателей, замены вводного кабеля и нового щитка.
                  </p>
                )}
              </div>
            </Card>
          )}

          <div className="flex gap-2">
            <Button 
              onClick={onClose}
              variant="outline"
              className="flex-1"
            >
              Отмена
            </Button>
            {selectedRoom && totalPoints > 0 && onAddToCart ? (
              <Button 
                onClick={handleAddToCart}
                className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
              >
                <Icon name="ShoppingCart" size={16} className="mr-2" />
                Добавить в задачи
              </Button>
            ) : (
              <Button 
                onClick={onClose}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
              >
                Понятно 👌🏻
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
