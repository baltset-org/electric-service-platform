import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import AdminHeader from '@/components/AdminHeader';
import AdminNavigation from '@/components/AdminNavigation';
import { useGoogleAutoSync } from '@/hooks/useGoogleAutoSync';
import BottomNavigation from '@/components/BottomNavigation';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { orders } = useCart();
  const [activeSection, setActiveSection] = useState('home');
  const [stats, setStats] = useState({
    clients: 0,
    orders: 0,
    totalRevenue: 0,
    avgCheck: 0,
    newOrders: 0,
    inProgress: 0,
    completed: 0
  });
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [smsAeroBalance, setSmsAeroBalance] = useState<number | null>(null);
  const [isLoadingSmsBalance, setIsLoadingSmsBalance] = useState(false);
  const [adminEmail, setAdminEmail] = useState('electro.me@yandex.ru');
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  
  // Автосинхронизация с Google Calendar/Tasks
  useGoogleAutoSync(orders);

  // Загрузка сохраненного email адреса
  useEffect(() => {
    const savedEmail = localStorage.getItem('admin_notification_email');
    if (savedEmail && savedEmail.trim()) {
      setAdminEmail(savedEmail.trim());
    }
  }, []);

  // Сохранение email адреса
  const handleSaveEmail = async () => {
    if (!adminEmail.trim()) {
      alert('Пожалуйста, укажите email адрес');
      return;
    }

    // Простая валидация email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(adminEmail.trim())) {
      alert('Пожалуйста, укажите корректный email адрес');
      return;
    }

    setIsSavingEmail(true);
    try {
      localStorage.setItem('admin_notification_email', adminEmail.trim());
      // Показываем уведомление об успешном сохранении
      alert('Email адрес успешно сохранен!');
    } catch (error) {
      console.error('Ошибка сохранения email:', error);
      alert('Ошибка сохранения email адреса');
    } finally {
      setIsSavingEmail(false);
    }
  };

  // Загрузка баланса SMS Aero
  useEffect(() => {
    const fetchSmsBalance = async () => {
      setIsLoadingSmsBalance(true);
      try {
        const response = await fetch('/api/sms-aero/balance');
        if (response.ok) {
          const data = await response.json();
          setSmsAeroBalance(data.balance);
        }
      } catch (err) {
        console.error('Ошибка загрузки баланса SMS Aero:', err);
      } finally {
        setIsLoadingSmsBalance(false);
      }
    };

    fetchSmsBalance();
    // Автообновление баланса каждые 5 минут
    const interval = setInterval(fetchSmsBalance, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleTopUpSmsBalance = () => {
    // Открыть модальное окно или перенаправить на страницу пополнения
    window.open('https://smsaero.ru/cabinet/finance/', '_blank');
  };

  // Загрузка статистики из заказов
  useEffect(() => {
    const calculateStats = () => {
      const totalOrders = orders.length;
      const newOrders = orders.filter(o => o.status === 'pending').length;
      const inProgress = orders.filter(o => ['confirmed', 'in-progress', 'on-the-way', 'arrived'].includes(o.status)).length;
      const completed = orders.filter(o => o.status === 'completed').length;
      
      const totalRevenue = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
      const avgCheck = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
      
      // Уникальные клиенты по номерам телефонов
      const uniqueClients = new Set(orders.map(o => o.phone)).size;
      
      setStats({
        clients: uniqueClients,
        orders: totalOrders,
        totalRevenue,
        avgCheck,
        newOrders,
        inProgress,
        completed
      });
      
      setIsLoadingStats(false);
    };
    
    calculateStats();
    
    // Попытка получить ссылку на Google Sheets
    const getSheetsUrl = async () => {
      try {
        const response = await fetch('/api/sheets/url');
        if (response.ok) {
          const data = await response.json();
          setSheetsUrl(data.url);
        }
      } catch (err) {
        console.log('Google Sheets URL не настроен');
      }
    };
    
    getSheetsUrl();
  }, [orders]);

  const menuItems = [
    { id: 'home', label: 'Главная', icon: 'Home' },
    { id: 'products', label: 'Товары и услуги', icon: 'Package', link: '/admin-products' },
    { id: 'pages', label: 'Конструктор страниц', icon: 'FileText', link: '/page-builder' },
    { id: 'seo', label: 'SEO Страницы', icon: 'Search', link: '/seo-builder' },
    { id: 'users', label: 'Пользователи', icon: 'Users', link: '/admin-users' },
    { id: 'orders', label: 'Заказы', icon: 'ShoppingCart' },
    { id: 'reviews', label: 'Отзывы', icon: 'Star' },
    { id: 'banners', label: 'Баннеры', icon: 'Image' },
    { id: 'mailings', label: 'Рассылки', icon: 'Send' },
    { id: 'settings', label: 'Настройки', icon: 'Settings' },
    { id: 'analytics', label: 'Аналитика', icon: 'BarChart3' },
    { id: 'integrations', label: 'Интеграции', icon: 'Plug' },
    { id: 'support', label: 'Техподдержка', icon: 'HelpCircle' }
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'home':
        return (
          <div className="space-y-6">
            {/* SMS Aero Balance Card */}
            <Card className="p-6 bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <Icon name="MessageSquare" size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">SMS Aero - Баланс</h3>
                    <p className="text-sm text-gray-600">Автоматическая синхронизация для SMS-уведомлений</p>
                  </div>
                </div>
                <div className="text-right">
                  {isLoadingSmsBalance ? (
                    <div className="flex items-center gap-2">
                      <Icon name="Loader2" size={20} className="animate-spin text-blue-600" />
                      <span className="text-sm text-gray-600">Загрузка...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-gray-900">
                        {smsAeroBalance !== null ? `${smsAeroBalance.toFixed(2)} ₽` : 'N/A'}
                      </p>
                      <p className="text-xs text-gray-500">Текущий баланс</p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3 mb-4 p-3 bg-blue-50 rounded-lg">
                <Icon name="Info" size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-700">
                  Этот баланс используется для отправки автоматических СМС-уведомлений клиентам о статусе заказов. 
                  Пополняйте баланс напрямую из админ-панели, не переходя на сайт SMS Aero.
                </p>
              </div>
              <div className="flex gap-3">
                <Button 
                  onClick={handleTopUpSmsBalance}
                  className="bg-blue-600 hover:bg-blue-700 flex-1"
                >
                  <Icon name="Wallet" size={16} className="mr-2" />
                  Пополнить баланс
                </Button>
                <Button 
                  onClick={() => {
                    setIsLoadingSmsBalance(true);
                    fetch('/api/sms-aero/balance')
                      .then(res => res.json())
                      .then(data => setSmsAeroBalance(data.balance))
                      .catch(err => console.error(err))
                      .finally(() => setIsLoadingSmsBalance(false));
                  }}
                  variant="outline"
                  className="border-blue-300"
                >
                  <Icon name="RefreshCw" size={16} className="mr-2" />
                  Обновить
                </Button>
              </div>
            </Card>
            
            {/* Google Sheets Dashboard */}
            {sheetsUrl && (
              <Card className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Icon name="FileSpreadsheet" size={32} className="text-green-600" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">Google Sheets Dashboard</h3>
                      <p className="text-sm text-gray-600">Все данные синхронизируются автоматически</p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => window.open(sheetsUrl, '_blank')}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Icon name="ExternalLink" size={16} className="mr-2" />
                    Открыть таблицу
                  </Button>
                </div>
              </Card>
            )}

            {/* Основная статистика с графиками */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card 
                className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate('/admin-users')}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{isLoadingStats ? '...' : stats.clients}</p>
                    <p className="text-sm text-gray-600">клиентов</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <Icon name="Users" size={20} className="text-blue-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-blue-200 rounded-t" style={{height: `${Math.min(100, (stats.clients / Math.max(stats.clients, stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-blue-300 rounded-t" style={{height: `${Math.min(100, (stats.clients / Math.max(stats.clients, stats.orders, 1)) * 80)}%`}}></div>
                  <div className="flex-1 bg-blue-400 rounded-t" style={{height: `${Math.min(100, (stats.clients / Math.max(stats.clients, stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-blue-300 rounded-t" style={{height: `${Math.min(100, (stats.clients / Math.max(stats.clients, stats.orders, 1)) * 60)}%`}}></div>
                </div>
              </Card>

              <Card 
                className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate('/all-orders')}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{isLoadingStats ? '...' : stats.orders}</p>
                    <p className="text-sm text-gray-600">заказов</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <Icon name="ShoppingCart" size={20} className="text-green-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-green-200 rounded-t" style={{height: `${Math.min(100, (stats.newOrders / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-green-300 rounded-t" style={{height: `${Math.min(100, (stats.inProgress / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-green-400 rounded-t" style={{height: `${Math.min(100, (stats.completed / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-green-300 rounded-t" style={{height: `${Math.min(100, (stats.orders / Math.max(stats.orders, 1)) * 90)}%`}}></div>
                </div>
              </Card>

              <Card className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{isLoadingStats ? '...' : stats.totalRevenue.toLocaleString()} ₽</p>
                    <p className="text-sm text-gray-600">сумма заказов</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <Icon name="Wallet" size={20} className="text-purple-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-purple-200 rounded-t" style={{height: '40%'}}></div>
                  <div className="flex-1 bg-purple-300 rounded-t" style={{height: '65%'}}></div>
                  <div className="flex-1 bg-purple-400 rounded-t" style={{height: '100%'}}></div>
                  <div className="flex-1 bg-purple-300 rounded-t" style={{height: '75%'}}></div>
                </div>
              </Card>

              <Card className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{isLoadingStats ? '...' : stats.avgCheck.toLocaleString()} ₽</p>
                    <p className="text-sm text-gray-600">средний чек</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                    <Icon name="TrendingUp" size={20} className="text-orange-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-orange-200 rounded-t" style={{height: '50%'}}></div>
                  <div className="flex-1 bg-orange-300 rounded-t" style={{height: '70%'}}></div>
                  <div className="flex-1 bg-orange-400 rounded-t" style={{height: '85%'}}></div>
                  <div className="flex-1 bg-orange-400 rounded-t" style={{height: '100%'}}></div>
                </div>
              </Card>
            </div>

            {/* Статусы заказов */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card 
                className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate('/all-orders?status=pending')}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{stats.newOrders}</p>
                    <p className="text-sm text-gray-600">новых заявок</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Icon name="Bell" size={20} className="text-yellow-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-yellow-200 rounded-t" style={{height: `${Math.min(100, (stats.newOrders / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-yellow-300 rounded-t" style={{height: `${Math.min(100, (stats.newOrders / Math.max(stats.orders, 1)) * 80)}%`}}></div>
                  <div className="flex-1 bg-yellow-400 rounded-t" style={{height: `${Math.min(100, (stats.newOrders / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-yellow-300 rounded-t" style={{height: `${Math.min(100, (stats.newOrders / Math.max(stats.orders, 1)) * 60)}%`}}></div>
                </div>
              </Card>
              
              <Card 
                className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate('/all-orders?status=in-progress')}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{stats.inProgress}</p>
                    <p className="text-sm text-gray-600">в работе</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <Icon name="Wrench" size={20} className="text-indigo-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-indigo-200 rounded-t" style={{height: `${Math.min(100, (stats.inProgress / Math.max(stats.orders, 1)) * 70)}%`}}></div>
                  <div className="flex-1 bg-indigo-300 rounded-t" style={{height: `${Math.min(100, (stats.inProgress / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-indigo-400 rounded-t" style={{height: `${Math.min(100, (stats.inProgress / Math.max(stats.orders, 1)) * 90)}%`}}></div>
                  <div className="flex-1 bg-indigo-300 rounded-t" style={{height: `${Math.min(100, (stats.inProgress / Math.max(stats.orders, 1)) * 80)}%`}}></div>
                </div>
              </Card>
              
              <Card 
                className="p-6 bg-gray-50 rounded-3xl border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate('/all-orders?status=completed')}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-gray-900">{stats.completed}</p>
                    <p className="text-sm text-gray-600">выполнено</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <Icon name="CheckCircle2" size={20} className="text-green-600" />
                  </div>
                </div>
                <div className="flex gap-1 h-12 items-end mt-4">
                  <div className="flex-1 bg-green-200 rounded-t" style={{height: `${Math.min(100, (stats.completed / Math.max(stats.orders, 1)) * 60)}%`}}></div>
                  <div className="flex-1 bg-green-300 rounded-t" style={{height: `${Math.min(100, (stats.completed / Math.max(stats.orders, 1)) * 85)}%`}}></div>
                  <div className="flex-1 bg-green-400 rounded-t" style={{height: `${Math.min(100, (stats.completed / Math.max(stats.orders, 1)) * 100)}%`}}></div>
                  <div className="flex-1 bg-green-400 rounded-t" style={{height: `${Math.min(100, (stats.completed / Math.max(stats.orders, 1)) * 95)}%`}}></div>
                </div>
              </Card>
            </div>

            <Card className="p-6 bg-gradient-to-r from-primary/10 to-primary/5">
              <div className="flex items-center gap-4">
                <Icon name="Gift" size={48} className="text-primary" />
                <div>
                  <h3 className="text-xl font-bold">Новое обновление платформы! 🎉</h3>
                  <p className="text-sm text-muted-foreground">Теперь доступна система ПРОФИ кабинетов для исполнителей</p>
                </div>
                <Button className="ml-auto">Читать подробнее</Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="font-bold text-lg mb-4">QR-код вашего магазина</h3>
                <div className="bg-muted h-40 rounded-lg flex items-center justify-center mb-4">
                  <Icon name="QrCode" size={80} className="text-muted-foreground" />
                </div>
                <Button className="w-full">Скачать QR-код</Button>
              </Card>

              <Card className="p-6">
                <h3 className="font-bold text-lg mb-4">Ваш тарифный план</h3>
                <div className="bg-gradient-to-r from-yellow-100 to-yellow-200 dark:from-yellow-900 dark:to-yellow-800 p-4 rounded-lg mb-4">
                  <p className="text-2xl font-bold">Премиум</p>
                  <p className="text-sm">Все возможности платформы</p>
                </div>
                <Button className="w-full" variant="outline">Управление подпиской</Button>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="font-bold text-lg mb-4">Ваш менеджер технической поддержки</h3>
              <div className="flex items-center gap-4">
                <Icon name="MessageCircle" size={48} className="text-primary" />
                <div>
                  <p className="font-medium">t.me/webbot_shop</p>
                  <Button size="sm" className="mt-2">Написать</Button>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-bold text-lg mb-4">Подключить уведомления о заказах в Telegram</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground">Укажите ваш ID</label>
                  <input 
                    type="text" 
                    className="w-full mt-2 px-4 py-2 border rounded-lg"
                    placeholder="Ваш Telegram ID"
                  />
                </div>
                <p className="text-sm text-green-600">✓ Уведомления подключены</p>
                <Button>Сохранить</Button>
                <p className="text-sm text-muted-foreground">или</p>
                <Button variant="outline">Запустите нашего бота</Button>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Icon name="Mail" size={20} />
                Настройка email для приёма заявок
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground block mb-2">
                    Email адрес для получения уведомлений о новых заявках
                  </label>
                  <input 
                    type="email" 
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full mt-2 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="electro.me@yandex.ru"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    На этот адрес будут приходить уведомления о всех новых заявках
                  </p>
                </div>
                {adminEmail && adminEmail.trim() && (
                  <p className="text-sm text-green-600 flex items-center gap-1">
                    <Icon name="Check" size={16} />
                    Уведомления будут отправляться на: <strong>{adminEmail}</strong>
                  </p>
                )}
                <Button 
                  onClick={handleSaveEmail}
                  disabled={isSavingEmail}
                  className="w-full"
                >
                  {isSavingEmail ? (
                    <>
                      <Icon name="Loader2" size={16} className="mr-2 animate-spin" />
                      Сохранение...
                    </>
                  ) : (
                    <>
                      <Icon name="Save" size={16} className="mr-2" />
                      Сохранить email
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        );
      
      case 'clients':
        return (
          <div>
            <h2 className="text-3xl font-bold mb-6">Клиенты</h2>
            <Card className="p-6">
              <p className="text-muted-foreground">Список клиентов пуст</p>
            </Card>
          </div>
        );
      
      case 'orders':
        return (
          <div>
            <h2 className="text-3xl font-bold mb-6">Заказы</h2>
            <Card className="p-6">
              <p className="text-muted-foreground">Заказов пока нет</p>
            </Card>
          </div>
        );
      
      default:
        return (
          <div>
            <h2 className="text-3xl font-bold mb-6">{menuItems.find(m => m.id === activeSection)?.label}</h2>
            <Card className="p-6">
              <p className="text-muted-foreground">Раздел в разработке</p>
            </Card>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <AdminHeader />
      <AdminNavigation />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-4 space-y-6">
        {renderContent()}
      </div>

      <BottomNavigation />
    </div>
  );
};

export default AdminDashboard;