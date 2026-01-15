import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Icon from '@/components/ui/icon';
import { toast } from '@/hooks/use-toast';

export interface NotificationConfig {
  id: string;
  title: string;
  message: string;
  delayMinutes: number;
  enabled: boolean;
  imageUrl?: string; // URL картинки для уведомления
  actionUrl?: string; // Ссылка куда пользователь попадёт при клике (по умолчанию /electrical)
}

const STORAGE_KEY = 'notification-configs';

export default function NotificationSettings() {
  const [configs, setConfigs] = useState<NotificationConfig[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<Omit<NotificationConfig, 'id'>>({
    title: 'Здравствуйте!',
    message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
    delayMinutes: 60,
    enabled: true,
    imageUrl: '',
    actionUrl: '/electrical'
  });

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setConfigs(parsed);
      } catch (e) {
        console.error('Failed to load notification configs:', e);
        // Загружаем дефолтные настройки
        const defaultConfig: NotificationConfig[] = [{
          id: 'abandoned-cart-1',
          title: 'Здравствуйте!',
          message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
          delayMinutes: 60,
          enabled: true,
          imageUrl: '',
          actionUrl: '/electrical'
        }];
        setConfigs(defaultConfig);
        saveConfigs(defaultConfig);
      }
    } else {
      // Первая загрузка - создаем дефолтные настройки
      const defaultConfig: NotificationConfig[] = [{
        id: 'abandoned-cart-1',
        title: 'Здравствуйте!',
        message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
        delayMinutes: 60,
        enabled: true
      }];
      setConfigs(defaultConfig);
      saveConfigs(defaultConfig);
    }
  };

  const saveConfigs = (configsToSave: NotificationConfig[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configsToSave));
  };

  const handleSave = () => {
    if (!formData.title.trim() || !formData.message.trim()) {
      toast({
        title: 'Ошибка',
        description: 'Заполните все обязательные поля',
        variant: 'destructive'
      });
      return;
    }

    if (formData.delayMinutes < 1) {
      toast({
        title: 'Ошибка',
        description: 'Время задержки должно быть не менее 1 минуты',
        variant: 'destructive'
      });
      return;
    }

    let updatedConfigs: NotificationConfig[];
    if (editingId) {
      updatedConfigs = configs.map(c => 
        c.id === editingId ? { ...formData, id: editingId } : c
      );
    } else {
      const newConfig: NotificationConfig = {
        ...formData,
        id: `notification-${Date.now()}`
      };
      updatedConfigs = [...configs, newConfig];
    }

    setConfigs(updatedConfigs);
    saveConfigs(updatedConfigs);
    setEditingId(null);
    setShowAddForm(false);
    setFormData({
      title: 'Здравствуйте!',
      message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
      delayMinutes: 60,
      enabled: true,
      imageUrl: '',
      actionUrl: '/electrical'
    });

    toast({
      title: 'Успешно',
      description: editingId ? 'Настройки уведомления обновлены' : 'Новое уведомление добавлено'
    });
  };

  const handleEdit = (config: NotificationConfig) => {
    setEditingId(config.id);
    setFormData({
      title: config.title,
      message: config.message,
      delayMinutes: config.delayMinutes,
      enabled: config.enabled,
      imageUrl: config.imageUrl || '',
      actionUrl: config.actionUrl || '/electrical'
    });
    setShowAddForm(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить это уведомление?')) {
      const updatedConfigs = configs.filter(c => c.id !== id);
      setConfigs(updatedConfigs);
      saveConfigs(updatedConfigs);
      toast({
        title: 'Успешно',
        description: 'Уведомление удалено'
      });
    }
  };

  const handleToggleEnabled = (id: string) => {
    const updatedConfigs = configs.map(c =>
      c.id === id ? { ...c, enabled: !c.enabled } : c
    );
    setConfigs(updatedConfigs);
    saveConfigs(updatedConfigs);
  };

  const handleCancel = () => {
    setEditingId(null);
    setShowAddForm(false);
    setFormData({
      title: 'Здравствуйте!',
      message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
      delayMinutes: 60,
      enabled: true,
      imageUrl: '',
      actionUrl: '/electrical'
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Управление push-уведомлениями</h2>
        <p className="text-sm text-gray-600 mt-1">
          Настройте текст и время отправки уведомлений для пользователей с брошенной корзиной
        </p>
        {!showAddForm && (
          <div className="mt-4">
            <Button
              onClick={() => {
                setShowAddForm(true);
                setEditingId(null);
                setFormData({
                  title: 'Здравствуйте!',
                  message: 'Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!',
                  delayMinutes: 60,
                  enabled: true
                });
              }}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
            >
              <Icon name="Plus" size={16} className="mr-2" />
              Добавить уведомление
            </Button>
          </div>
        )}
      </div>

      {showAddForm && (
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
          <h3 className="text-lg font-semibold mb-4">
            {editingId ? 'Редактировать уведомление' : 'Добавить новое уведомление'}
          </h3>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Заголовок уведомления</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Здравствуйте!"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="message">Текст уведомления</Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Ваш список задач сохранён на baltset39.ru 😊 Продолжите оформление — когда будет удобно!"
                className="mt-1 min-h-[100px]"
              />
            </div>
            <div>
              <Label htmlFor="delay">Время задержки (в минутах)</Label>
              <Input
                id="delay"
                type="number"
                min="1"
                value={formData.delayMinutes}
                onChange={(e) => setFormData({ ...formData, delayMinutes: parseInt(e.target.value) || 60 })}
                placeholder="60"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Уведомление будет отправлено через указанное количество минут после последней активности пользователя
              </p>
            </div>
            <div>
              <Label htmlFor="imageUrl">URL картинки (опционально)</Label>
              <Input
                id="imageUrl"
                type="url"
                value={formData.imageUrl || ''}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://example.com/image.jpg"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Картинка будет отображаться в push-уведомлении
              </p>
              {formData.imageUrl && (
                <div className="mt-2">
                  <img src={formData.imageUrl} alt="Preview" className="w-32 h-32 object-cover rounded-lg border" onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }} />
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="actionUrl">Ссылка при клике (опционально)</Label>
              <Input
                id="actionUrl"
                type="text"
                value={formData.actionUrl || '/electrical'}
                onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value || '/electrical' })}
                placeholder="/electrical"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Куда пользователь попадёт при клике на push-уведомление (по умолчанию: /electrical)
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="enabled"
                checked={formData.enabled}
                onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <Label htmlFor="enabled" className="cursor-pointer">
                Уведомление активно
              </Label>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleSave} className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                <Icon name="Check" size={16} className="mr-2" />
                Сохранить
              </Button>
              <Button variant="outline" onClick={handleCancel}>
                Отмена
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        {configs.map((config) => (
          <Card key={config.id} className="p-4 bg-white border-2 border-gray-100 hover:border-blue-200 transition-all">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h4 className="text-lg font-semibold">{config.title}</h4>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      config.enabled
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {config.enabled ? 'Активно' : 'Неактивно'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{config.message}</p>
                <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
                  <span>⏱ Задержка: {config.delayMinutes} мин</span>
                  {config.actionUrl && (
                    <span>🔗 Ссылка: {config.actionUrl}</span>
                  )}
                </div>
                {config.imageUrl && (
                  <div className="mt-2">
                    <img src={config.imageUrl} alt="Preview" className="w-24 h-24 object-cover rounded-lg border" onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }} />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggleEnabled(config.id)}
                  title={config.enabled ? 'Деактивировать' : 'Активировать'}
                >
                  <Icon name={config.enabled ? 'EyeOff' : 'Eye'} size={16} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleEdit(config)}
                  title="Редактировать"
                >
                  <Icon name="Edit" size={16} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(config.id)}
                  title="Удалить"
                  className="text-red-600 hover:text-red-700"
                >
                  <Icon name="Trash2" size={16} />
                </Button>
              </div>
            </div>
          </Card>
        ))}
        {configs.length === 0 && !showAddForm && (
          <Card className="p-8 text-center bg-gray-50 border-2 border-dashed border-gray-200">
            <Icon name="Bell" size={48} className="mx-auto mb-3 text-gray-400" />
            <p className="text-gray-600">Нет настроенных уведомлений</p>
            <p className="text-sm text-gray-500 mt-1">Добавьте первое уведомление, чтобы начать</p>
          </Card>
        )}
      </div>
    </div>
  );
}

