import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import Icon from '@/components/ui/icon';
import { toast } from '@/hooks/use-toast';
import { SkeletonLoader } from '@/components/ui/loading-spinner';
import {
  getPromoCodes,
  createPromoCode,
  updatePromoCode,
  deletePromoCode,
  togglePromoCodeStatus,
  formatDiscount,
  getPromoCodesStats,
} from '@/lib/promocodeApi';
import type { PromoCode, PromoCodeFormData, PromoCodeType } from '@/types/promocode';

interface PromoCodeFormState {
  code: string;
  type: PromoCodeType;
  value: string;
  min_order_amount: string;
  start_date: string;
  end_date: string;
  max_uses: string;
  max_uses_per_user: string;
  is_active: boolean;
  description: string;
  // Новые поля для таймера и push-уведомлений
  timer_enabled: boolean;
  timer_duration_hours: string;
  timer_start_time: string;
  repeat_interval_days: string;
  push_notification_enabled: boolean;
  push_notification_hours_before: string;
  push_notification_message: string;
}

const emptyForm: PromoCodeFormState = {
  code: '',
  type: 'percentage',
  value: '',
  min_order_amount: '',
  start_date: '',
  end_date: '',
  max_uses: '',
  max_uses_per_user: '',
  is_active: true,
  description: '',
  timer_enabled: false,
  timer_duration_hours: '24',
  timer_start_time: '09:00',
  repeat_interval_days: '',
  push_notification_enabled: false,
  push_notification_hours_before: '5',
  push_notification_message: '',
};

export default function PromoCodeManager() {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingPromoCode, setEditingPromoCode] = useState<PromoCode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState<PromoCodeFormState>(emptyForm);
  const [stats, setStats] = useState({
    totalCodes: 0,
    activeCodes: 0,
    totalUsages: 0,
    totalDiscount: 0,
  });

  // Load promo codes on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [codes, statsData] = await Promise.all([
        getPromoCodes(),
        getPromoCodesStats(),
      ]);
      setPromoCodes(codes);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading promocodes:', error);
      toast({
        title: 'Ошибка загрузки',
        description: 'Не удалось загрузить промокоды',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenForm = (promoCode?: PromoCode) => {
    if (promoCode) {
      setEditingPromoCode(promoCode);
      setForm({
        code: promoCode.code,
        type: promoCode.type,
        value: promoCode.value.toString(),
        min_order_amount: promoCode.min_order_amount?.toString() || '',
        start_date: promoCode.start_date ? promoCode.start_date.split('T')[0] : '',
        end_date: promoCode.end_date ? promoCode.end_date.split('T')[0] : '',
        max_uses: promoCode.max_uses?.toString() || '',
        max_uses_per_user: promoCode.max_uses_per_user?.toString() || '',
        is_active: promoCode.is_active,
        description: promoCode.description || '',
        timer_enabled: promoCode.timer_enabled || false,
        timer_duration_hours: promoCode.timer_duration_hours?.toString() || '24',
        timer_start_time: promoCode.timer_start_time || '09:00',
        repeat_interval_days: promoCode.repeat_interval_days?.toString() || '',
        push_notification_enabled: promoCode.push_notification_enabled || false,
        push_notification_hours_before: promoCode.push_notification_hours_before?.toString() || '5',
        push_notification_message: promoCode.push_notification_message || '',
      });
    } else {
      setEditingPromoCode(null);
      setForm(emptyForm);
    }
    setShowForm(true);
  };

  const handleSave = async () => {
    // Validation
    if (!form.code.trim()) {
      toast({
        title: 'Ошибка',
        description: 'Введите код промокода',
        variant: 'destructive',
      });
      return;
    }

    const value = parseFloat(form.value);
    if (isNaN(value) || value <= 0) {
      toast({
        title: 'Ошибка',
        description: 'Введите корректное значение скидки',
        variant: 'destructive',
      });
      return;
    }

    if (form.type === 'percentage' && value > 100) {
      toast({
        title: 'Ошибка',
        description: 'Процент скидки не может быть больше 100%',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);

      const formData: PromoCodeFormData = {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value,
        min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : undefined,
        start_date: form.start_date || undefined,
        end_date: form.end_date || undefined,
        max_uses: form.max_uses ? parseInt(form.max_uses) : undefined,
        max_uses_per_user: form.max_uses_per_user ? parseInt(form.max_uses_per_user) : undefined,
        is_active: form.is_active,
        description: form.description || undefined,
        timer_enabled: form.timer_enabled,
        timer_duration_hours: form.timer_enabled && form.timer_duration_hours ? parseInt(form.timer_duration_hours) : undefined,
        timer_start_time: form.timer_enabled && form.timer_start_time ? form.timer_start_time : undefined,
        repeat_interval_days: form.timer_enabled && form.repeat_interval_days ? parseInt(form.repeat_interval_days) : undefined,
        // ВАЖНО: Сохраняем настройки push-уведомлений всегда, даже если они отключены
        // Это позволяет сохранить настройки для будущего использования
        push_notification_enabled: form.push_notification_enabled,
        push_notification_hours_before: form.push_notification_hours_before ? parseInt(form.push_notification_hours_before) : undefined,
        push_notification_message: form.push_notification_message || undefined,
      };

      if (editingPromoCode) {
        const updated = await updatePromoCode(editingPromoCode.id, formData);
        setPromoCodes(promoCodes.map((p) => (p.id === editingPromoCode.id ? updated : p)));
        toast({
          title: 'Успешно',
          description: 'Промокод обновлён',
        });
      } else {
        const created = await createPromoCode(formData);
        setPromoCodes([created, ...promoCodes]);
        toast({
          title: 'Успешно',
          description: 'Промокод создан',
        });
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingPromoCode(null);

      // Refresh stats
      const statsData = await getPromoCodesStats();
      setStats(statsData);
    } catch (error: any) {
      console.error('Error saving promocode:', error);
      console.error('Form data:', form);
      console.error('Editing promo code:', editingPromoCode);
      
      // Более детальное сообщение об ошибке
      let errorMessage = error.message || 'Не удалось сохранить промокод';
      
      // Если ошибка связана с отсутствием колонок
      if (errorMessage.includes('Колонка не существует') || errorMessage.includes('column') || errorMessage.includes('42703')) {
        errorMessage = 'Колонки для push-уведомлений не существуют. Выполните SQL скрипт update_first500_promo.sql в Supabase SQL Editor.';
      }
      
      toast({
        title: 'Ошибка',
        description: errorMessage,
        variant: 'destructive',
        duration: 10000, // Показывать дольше для важных ошибок
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Удалить этот промокод?')) return;

    try {
      await deletePromoCode(id);
      setPromoCodes(promoCodes.filter((p) => p.id !== id));
      toast({
        title: 'Успешно',
        description: 'Промокод удалён',
      });

      // Refresh stats
      const statsData = await getPromoCodesStats();
      setStats(statsData);
    } catch (error) {
      console.error('Error deleting promocode:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось удалить промокод',
        variant: 'destructive',
      });
    }
  };

  const handleToggleStatus = async (promoCode: PromoCode) => {
    try {
      const updated = await togglePromoCodeStatus(promoCode.id, !promoCode.is_active);
      setPromoCodes(promoCodes.map((p) => (p.id === promoCode.id ? updated : p)));
      toast({
        title: 'Успешно',
        description: updated.is_active ? 'Промокод активирован' : 'Промокод деактивирован',
      });
    } catch (error) {
      console.error('Error toggling status:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось изменить статус',
        variant: 'destructive',
      });
    }
  };

  const filteredPromoCodes = promoCodes.filter(
    (p) =>
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const isExpired = (promoCode: PromoCode) => {
    if (!promoCode.end_date) return false;
    return new Date(promoCode.end_date) < new Date();
  };

  const isNotStarted = (promoCode: PromoCode) => {
    if (!promoCode.start_date) return false;
    return new Date(promoCode.start_date) > new Date();
  };

  const getStatusBadge = (promoCode: PromoCode) => {
    if (!promoCode.is_active) {
      return <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700">Неактивен</span>;
    }
    if (isExpired(promoCode)) {
      return <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700">Истёк</span>;
    }
    if (isNotStarted(promoCode)) {
      return <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-700">Запланирован</span>;
    }
    if (promoCode.max_uses && promoCode.usage_count >= promoCode.max_uses) {
      return <span className="px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-700">Исчерпан</span>;
    }
    return <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700">Активен</span>;
  };

  if (loading) {
    return (
      <Card className="p-6">
        <SkeletonLoader />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
              <Icon name="Tag" size={20} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-900">{stats.totalCodes}</p>
              <p className="text-xs text-blue-700">Всего промокодов</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
              <Icon name="Check" size={20} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-900">{stats.activeCodes}</p>
              <p className="text-xs text-green-700">Активных</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center">
              <Icon name="TrendingUp" size={20} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-900">{stats.totalUsages}</p>
              <p className="text-xs text-purple-700">Использований</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center">
              <Icon name="Percent" size={20} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-orange-900">{stats.totalDiscount.toLocaleString('ru-RU')} ₽</p>
              <p className="text-xs text-orange-700">Сумма скидок</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              {editingPromoCode ? 'Редактировать промокод' : 'Создать промокод'}
            </h2>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Код промокода *</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="SALE2024"
                  className="uppercase"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Только буквы и цифры, без пробелов
                </p>
              </div>
              <div>
                <Label>Тип скидки *</Label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as PromoCodeType })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                >
                  <option value="percentage">Процент (%)</option>
                  <option value="fixed">Фиксированная сумма (₽)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Значение скидки *</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    placeholder={form.type === 'percentage' ? '10' : '500'}
                    min="0"
                    max={form.type === 'percentage' ? '100' : undefined}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
                    {form.type === 'percentage' ? '%' : '₽'}
                  </span>
                </div>
              </div>
              <div>
                <Label>Минимальная сумма заказа</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={form.min_order_amount}
                    onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                    placeholder="1000"
                    min="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">₽</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Дата начала</Label>
                <Input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Дата окончания</Label>
                <Input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Макс. использований (всего)</Label>
                <Input
                  type="number"
                  value={form.max_uses}
                  onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                  placeholder="100"
                  min="1"
                />
              </div>
              <div>
                <Label>Макс. на пользователя</Label>
                <Input
                  type="number"
                  value={form.max_uses_per_user}
                  onChange={(e) => setForm({ ...form, max_uses_per_user: e.target.value })}
                  placeholder="1"
                  min="1"
                />
              </div>
            </div>

            <div>
              <Label>Описание (для админа)</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Новогодняя акция для новых клиентов"
                rows={2}
              />
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <Switch
                checked={form.is_active}
                onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
              />
              <div>
                <Label className="cursor-pointer">Промокод активен</Label>
                <p className="text-xs text-muted-foreground">
                  Неактивные промокоды не могут быть применены
                </p>
              </div>
            </div>

            {/* Секция настроек таймера */}
            <div className="border-t pt-4 space-y-4">
              <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                <Switch
                  checked={form.timer_enabled}
                  onCheckedChange={(checked) => setForm({ ...form, timer_enabled: checked })}
                />
                <div>
                  <Label className="cursor-pointer">Включить таймер активации</Label>
                  <p className="text-xs text-muted-foreground">
                    Промокод будет доступен только в течение ограниченного времени
                  </p>
                </div>
              </div>

              {form.timer_enabled && (
                <div className="space-y-4 pl-4 border-l-2 border-blue-200">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Длительность таймера (часы)</Label>
                      <Input
                        type="number"
                        value={form.timer_duration_hours}
                        onChange={(e) => setForm({ ...form, timer_duration_hours: e.target.value })}
                        placeholder="24"
                        min="1"
                        max="168"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Например, 24 для суток
                      </p>
                    </div>
                    <div>
                      <Label>Время начала акции</Label>
                      <Input
                        type="time"
                        value={form.timer_start_time}
                        onChange={(e) => setForm({ ...form, timer_start_time: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Время начала акции (например, 09:00)
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label>Повторять акцию через (дней)</Label>
                    <Input
                      type="number"
                      value={form.repeat_interval_days}
                      onChange={(e) => setForm({ ...form, repeat_interval_days: e.target.value })}
                      placeholder="Оставьте пустым, чтобы не повторять"
                      min="1"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Через сколько дней автоматически повторять акцию (оставьте пустым, чтобы не повторять)
                    </p>
                  </div>
                </div>
              )}

              {/* Секция push-уведомлений */}
              <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg">
                <Switch
                  checked={form.push_notification_enabled}
                  onCheckedChange={(checked) => setForm({ ...form, push_notification_enabled: checked })}
                />
                <div>
                  <Label className="cursor-pointer">Включить push-уведомления</Label>
                  <p className="text-xs text-muted-foreground">
                    Отправлять уведомления пользователям о промокоде
                  </p>
                </div>
              </div>

              {form.push_notification_enabled && (
                <div className="space-y-4 pl-4 border-l-2 border-purple-200">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>За сколько часов до конца</Label>
                      <Input
                        type="number"
                        value={form.push_notification_hours_before}
                        onChange={(e) => setForm({ ...form, push_notification_hours_before: e.target.value })}
                        placeholder="5"
                        min="1"
                        max="24"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        За сколько часов до конца акции отправлять уведомление
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label>Текст уведомления</Label>
                    <Textarea
                      value={form.push_notification_message}
                      onChange={(e) => setForm({ ...form, push_notification_message: e.target.value })}
                      placeholder="Например: У нас есть промокод FIRST500 на скидку для первого заказа! Осталось 5 часов до конца акции."
                      rows={3}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Текст push-уведомления для пользователей
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={handleSave} disabled={saving} className="flex-1">
                {saving ? (
                  <>
                    <Icon name="RefreshCw" size={16} className="mr-2 animate-spin" />
                    Сохранение...
                  </>
                ) : (
                  <>
                    <Icon name="Save" size={16} className="mr-2" />
                    Сохранить
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setForm(emptyForm);
                  setEditingPromoCode(null);
                }}
                className="flex-1"
              >
                Отмена
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* List */}
      <Card className="p-6">
        <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Input
            placeholder="Поиск по коду или описанию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
          <Button
            onClick={() => handleOpenForm()}
            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white whitespace-nowrap"
          >
            <Icon name="Plus" size={16} className="mr-2" />
            Создать промокод
          </Button>
        </div>

        {filteredPromoCodes.length === 0 ? (
          <div className="text-center py-12">
            <Icon name="Tag" size={64} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {promoCodes.length === 0 ? 'Нет промокодов' : 'Промокоды не найдены'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {promoCodes.length === 0
                ? 'Создайте первый промокод для привлечения клиентов'
                : 'Попробуйте изменить поисковый запрос'}
            </p>
            {promoCodes.length === 0 && (
              <Button onClick={() => handleOpenForm()}>
                <Icon name="Plus" size={16} className="mr-2" />
                Создать первый промокод
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPromoCodes.map((promoCode) => (
              <Card key={promoCode.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold font-mono text-blue-600">{promoCode.code}</h3>
                      {getStatusBadge(promoCode)}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                      <span className="font-semibold text-green-600">
                        {formatDiscount(promoCode)}
                      </span>
                      {promoCode.min_order_amount && (
                        <span>
                          <Icon name="ShoppingCart" size={14} className="inline mr-1" />
                          от {promoCode.min_order_amount.toLocaleString('ru-RU')} ₽
                        </span>
                      )}
                      <span>
                        <Icon name="Users" size={14} className="inline mr-1" />
                        {promoCode.usage_count}
                        {promoCode.max_uses && ` / ${promoCode.max_uses}`} исп.
                      </span>
                    </div>
                    {promoCode.description && (
                      <p className="text-sm text-gray-500 mb-2">{promoCode.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      {promoCode.start_date && (
                        <span>
                          <Icon name="Calendar" size={12} className="inline mr-1" />
                          С {new Date(promoCode.start_date).toLocaleDateString('ru-RU')}
                        </span>
                      )}
                      {promoCode.end_date && (
                        <span>
                          <Icon name="CalendarX" size={12} className="inline mr-1" />
                          До {new Date(promoCode.end_date).toLocaleDateString('ru-RU')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggleStatus(promoCode)}
                      title={promoCode.is_active ? 'Деактивировать' : 'Активировать'}
                    >
                      <Icon name={promoCode.is_active ? 'ToggleRight' : 'ToggleLeft'} size={16} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleOpenForm(promoCode)}
                      title="Редактировать"
                    >
                      <Icon name="Edit" size={16} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(promoCode.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      title="Удалить"
                    >
                      <Icon name="Trash2" size={16} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
