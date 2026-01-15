import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ServiceSubcategory } from './types';

interface AddSubcategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (subcategory: Omit<ServiceSubcategory, 'id'>) => void;
  editingSubcategory?: ServiceSubcategory;
  containerName: string;
}

export default function AddSubcategoryModal({
  open,
  onClose,
  onSave,
  editingSubcategory,
  containerName
}: AddSubcategoryModalProps) {
  const [formData, setFormData] = useState({
    name: editingSubcategory?.name || '',
    slug: editingSubcategory?.slug || '',
    description: editingSubcategory?.description || '',
    order: editingSubcategory?.order || 0
  });

  const generateSlug = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9а-яё\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleNameChange = (name: string) => {
    setFormData({
      ...formData,
      name,
      slug: formData.slug || generateSlug(name)
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    onSave({
      name: formData.name.trim(),
      slug: formData.slug.trim() || generateSlug(formData.name),
      description: formData.description.trim() || undefined,
      order: formData.order || 0
    });

    // Сброс формы
    setFormData({
      name: '',
      slug: '',
      description: '',
      order: 0
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingSubcategory ? 'Редактировать подкатегорию' : 'Добавить подкатегорию'}
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-1">
            Контейнер: {containerName}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <Label>Название подкатегории *</Label>
            <Input
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Например: Работа в электрощите"
              required
            />
          </div>

          <div>
            <Label>Slug (URL-адрес) *</Label>
            <Input
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="rabota-v-elektroschite"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Автоматически генерируется из названия
            </p>
          </div>

          <div>
            <Label>Описание</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Краткое описание подкатегории"
              rows={2}
            />
          </div>

          <div>
            <Label>Порядок сортировки</Label>
            <Input
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
              min="0"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingSubcategory ? 'Сохранить' : 'Добавить'}
            </Button>
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Отмена
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

