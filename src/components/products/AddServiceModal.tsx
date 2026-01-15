import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ServiceOption } from './types';

interface AddServiceModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (service: ServiceOption) => void;
  containerName: string;
}

export default function AddServiceModal({ open, onClose, onAdd, containerName }: AddServiceModalProps) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [price, setPrice] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) {
      alert('Введите название услуги');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      alert('Введите корректную цену');
      return;
    }

    const newService: ServiceOption = {
      id: `service-${Date.now()}`,
      name: duration ? `${name} — ${duration}` : name,
      price: parseFloat(price),
      quantity: 1,
      enabled: false
    };

    onAdd(newService);
    
    // Сброс формы
    setName('');
    setDuration('');
    setPrice('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Добавить услугу в "{containerName}"</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Название услуги */}
          <div>
            <Label>Название услуги *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Подвес хрусталя"
            />
          </div>

          {/* Длительность (необязательно) */}
          <div>
            <Label>Длительность (необязательно)</Label>
            <Input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Например: 1 час"
            />
            <p className="text-xs text-gray-500 mt-1">
              Будет отображаться между названием и ценой
            </p>
          </div>

          {/* Цена */}
          <div>
            <Label>Цена *</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1500"
                min="0"
                step="50"
              />
              <span className="text-gray-500 font-medium">₽</span>
            </div>
          </div>

          {/* Превью */}
          {name && price && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <Label className="text-xs text-gray-600 mb-2 block">Превью:</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-700">
                  {duration ? `${name} — ${duration}` : name}
                </span>
                <span className="text-sm font-bold text-blue-700 ml-auto">
                  {price} ₽
                </span>
              </div>
            </div>
          )}

          {/* Кнопки */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              onClick={handleSubmit}
              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              Добавить услугу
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
