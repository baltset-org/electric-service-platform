import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';

interface Order {
  id: string;
  date: string;
  source: string;
  name: string;
  phone: string;
  category: string;
  problem: string;
  address: string;
  status: string;
  master: string;
  price: string;
  rating: string;
}

interface Master {
  id: string;
  telegram_id: string;
  name: string;
  phone: string;
  specialization: string;
  rating: string;
  orders_completed: string;
  earned: string;
  status: string;
  isActive?: boolean; // Добавляем поле для активации мастера
}

interface Stats {
  total_orders: number;
  new_orders: number;
  in_progress: number;
  completed: number;
  total_revenue: number;
  total_commission: number;
}

interface Settings {
  master_earnings_percent: number;
  platform_commission_percent: number;
}

export default function AdminPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [settings, setSettings] = useState<Settings>({ master_earnings_percent: 70, platform_commission_percent: 30 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'masters' | 'stats' | 'settings'>('orders');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    loadData();
    
    // Проверяем хэш URL для автоматического переключения на вкладку Настройки
    if (window.location.hash === '#settings') {
      setActiveTab('settings');
    }
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Загружаем заявки
      const ordersRes = await fetch('/api/sheets/orders');
      const ordersData = await ordersRes.json();
      setOrders(ordersData);

      // Загружаем мастеров
      const mastersRes = await fetch('/api/sheets/masters');
      const mastersData = await mastersRes.json();
      setMasters(mastersData);

      // Загружаем статистику
      const statsRes = await fetch('/api/sheets/stats');
      const statsData = await statsRes.json();
      setStats(statsData);

      // Загружаем настройки
      try {
        const settingsRes = await fetch('/api/settings');
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setSettings(settingsData);
        }
      } catch (e) {
        console.log('Настройки не найдены, используются значения по умолчанию');
      }

      setLoading(false);
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSavingSettings(true);
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      
      if (response.ok) {
        alert('✅ Настройки сохранены!');
      } else {
        alert('❌ Ошибка сохранения');
      }
    } catch (error) {
      console.error('Ошибка:', error);
      alert('❌ Ошибка сохранения');
    } finally {
      setSavingSettings(false);
    }
  };

  // Функция активации/деактивации мастера
  const toggleMasterStatus = async (master: Master) => {
    try {
      const newStatus = !master.isActive;
      
      // Обновляем статус мастера в localStorage (так как у нас используется AuthContext)
      const usersData = localStorage.getItem('users') || '{}';
      const users = JSON.parse(usersData);
      
      // Находим пользователя по телефону
      const userKey = Object.keys(users).find(key => users[key].phone === master.phone);
      
      if (userKey) {
        users[userKey].isActive = newStatus;
        localStorage.setItem('users', JSON.stringify(users));
        
        // Обновляем состояние
        setMasters(masters.map(m => 
          m.id === master.id ? { ...m, isActive: newStatus, status: newStatus ? 'Активен' : 'Неактивен' } : m
        ));
        
        alert(newStatus ? `✅ Мастер ${master.name} активирован! Теперь он может видеть заявки.` : `⚠️ Мастер ${master.name} деактивирован.`);
      } else {
        alert('❌ Пользователь не найден');
      }
    } catch (error) {
      console.error('Ошибка активации:', error);
      alert('❌ Ошибка обновления статуса');
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Новая': 'bg-blue-100 text-blue-800',
      'В работе': 'bg-yellow-100 text-yellow-800',
      'Выполнена': 'bg-green-100 text-green-800',
      'Отменена': 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Загрузка данных...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PageHeader />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Админ-панель</h1>
          <p className="text-gray-600">Управление заявками и мастерами через Google Sheets</p>
        </div>

        {/* Статистика */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Всего заявок</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.total_orders}</p>
                </div>
                <Icon name="FileText" size={32} className="text-blue-600" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Новых заявок</p>
                  <p className="text-3xl font-bold text-blue-600">{stats.new_orders}</p>
                </div>
                <Icon name="AlertCircle" size={32} className="text-blue-600" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Выполнено</p>
                  <p className="text-3xl font-bold text-green-600">{stats.completed}</p>
                </div>
                <Icon name="CheckCircle" size={32} className="text-green-600" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">В работе</p>
                  <p className="text-3xl font-bold text-yellow-600">{stats.in_progress}</p>
                </div>
                <Icon name="Clock" size={32} className="text-yellow-600" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Выручка</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.total_revenue.toLocaleString('ru-RU')} ₽</p>
                </div>
                <Icon name="DollarSign" size={32} className="text-green-600" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Комиссия (30%)</p>
                  <p className="text-3xl font-bold text-purple-600">{stats.total_commission.toLocaleString('ru-RU')} ₽</p>
                </div>
                <Icon name="TrendingUp" size={32} className="text-purple-600" />
              </div>
            </Card>
          </div>
        )}

        {/* Вкладки */}
        <div className="flex gap-2 mb-6">
          <Button
            onClick={() => setActiveTab('orders')}
            variant={activeTab === 'orders' ? 'default' : 'outline'}
          >
            <Icon name="FileText" size={16} className="mr-2" />
            Заявки ({orders.length})
          </Button>
          <Button
            onClick={() => setActiveTab('masters')}
            variant={activeTab === 'masters' ? 'default' : 'outline'}
          >
            <Icon name="Users" size={16} className="mr-2" />
            Мастера ({masters.length})
          </Button>
          <Button
            onClick={() => setActiveTab('settings')}
            variant={activeTab === 'settings' ? 'default' : 'outline'}
          >
            <Icon name="Settings" size={16} className="mr-2" />
            Настройки
          </Button>
        </div>

        {/* Заявки */}
        {activeTab === 'orders' && (
          <Card className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Заявки</h2>
              <Button onClick={loadData} variant="outline" size="sm">
                <Icon name="RefreshCw" size={16} className="mr-2" />
                Обновить
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">ID</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Дата</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Клиент</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Категория</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Проблема</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Статус</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Мастер</th>
                    <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600">Цена</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">#{order.id}</td>
                      <td className="py-3 px-4 text-sm">{order.date}</td>
                      <td className="py-3 px-4 text-sm">
                        <div className="font-medium">{order.name}</div>
                        <div className="text-gray-500 text-xs">{order.phone}</div>
                      </td>
                      <td className="py-3 px-4 text-sm">{order.category}</td>
                      <td className="py-3 px-4 text-sm max-w-xs truncate">{order.problem}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm">{order.master || '—'}</td>
                      <td className="py-3 px-4 text-sm font-medium">{order.price ? `${order.price} ₽` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {orders.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  Заявок пока нет
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Мастера */}
        {activeTab === 'masters' && (
          <Card className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Мастера</h2>
              <Button onClick={loadData} variant="outline" size="sm">
                <Icon name="RefreshCw" size={16} className="mr-2" />
                Обновить
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {masters.map((master) => (
                <Card key={master.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-lg">{master.name}</h3>
                      <p className="text-sm text-gray-600">{master.specialization}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      (master.isActive !== false && master.status === 'Активен') ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {master.isActive === false ? 'На модерации' : master.status}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Телефон:</span>
                      <span className="font-medium">{master.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Рейтинг:</span>
                      <span className="font-medium">⭐ {master.rating}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Заказов:</span>
                      <span className="font-medium">{master.orders_completed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Заработано:</span>
                      <span className="font-medium text-green-600">{master.earned} ₽</span>
                    </div>
                  </div>

                  {/* Кнопка активации/деактивации */}
                  <Button 
                    onClick={() => toggleMasterStatus(master)}
                    variant={master.isActive === false ? 'default' : 'outline'}
                    className="w-full"
                    size="sm"
                  >
                    {master.isActive === false ? (
                      <>
                        <Icon name="CheckCircle" size={16} className="mr-2" />
                        Активировать мастера
                      </>
                    ) : (
                      <>
                        <Icon name="XCircle" size={16} className="mr-2" />
                        Деактивировать
                      </>
                    )}
                  </Button>
                </Card>
              ))}
            </div>

            {masters.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                Мастеров пока нет
              </div>
            )}
          </Card>
        )}

        {/* Настройки */}
        {activeTab === 'settings' && (
          <Card className="p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-2">Настройки системы</h2>
              <p className="text-gray-600">Управление комиссией и заработком мастеров</p>
            </div>

            <div className="max-w-2xl space-y-6">
              {/* Процент мастера */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  💵 Процент заработка мастера
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={settings.master_earnings_percent}
                    onChange={(e) => setSettings({ 
                      ...settings, 
                      master_earnings_percent: parseInt(e.target.value) || 0,
                      platform_commission_percent: 100 - (parseInt(e.target.value) || 0)
                    })}
                    className="w-32 px-4 py-3 text-2xl font-bold text-center border-2 border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-3xl font-bold text-blue-600">%</span>
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  Мастер получает {settings.master_earnings_percent}% от стоимости заказа
                </p>
              </div>

              {/* Комиссия платформы */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  🏛 Комиссия платформы
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-32 px-4 py-3 text-2xl font-bold text-center bg-white border-2 border-purple-300 rounded-lg">
                    {settings.platform_commission_percent}
                  </div>
                  <span className="text-3xl font-bold text-purple-600">%</span>
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  Платформа получает {settings.platform_commission_percent}% комиссии
                </p>
              </div>

              {/* Пример расчёта */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <h3 className="font-semibold text-gray-700 mb-3">📊 Пример расчёта:</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Стоимость заказа:</span>
                    <span className="font-bold">10 000 ₽</span>
                  </div>
                  <div className="flex justify-between text-blue-600">
                    <span>Мастеру ({settings.master_earnings_percent}%):</span>
                    <span className="font-bold">{(10000 * settings.master_earnings_percent / 100).toLocaleString()} ₽</span>
                  </div>
                  <div className="flex justify-between text-purple-600">
                    <span>Платформе ({settings.platform_commission_percent}%):</span>
                    <span className="font-bold">{(10000 * settings.platform_commission_percent / 100).toLocaleString()} ₽</span>
                  </div>
                </div>
              </div>

              {/* Кнопка сохранения */}
              <Button 
                onClick={saveSettings} 
                disabled={savingSettings}
                className="w-full py-6 text-lg"
              >
                {savingSettings ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Сохранение...
                  </>
                ) : (
                  <>
                    <Icon name="Save" size={20} className="mr-2" />
                    Сохранить настройки
                  </>
                )}
              </Button>
            </div>
          </Card>
        )}

        {/* Ссылка на Google Sheets */}
        <div className="mt-8 text-center">
          <a
            href="https://docs.google.com/spreadsheets/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
          >
            <Icon name="ExternalLink" size={16} />
            Открыть Google Sheets
          </a>
        </div>
      </div>
    </div>
  );
}
