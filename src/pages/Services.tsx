import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import ContactModal from '@/components/ContactModal';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import Landing from '@/components/Landing';
import BottomNavigation from '@/components/BottomNavigation';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { Notification } from '@/types/notification';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function Services() {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const [showContactModal, setShowContactModal] = useState(false);
  const [showClearCartDialog, setShowClearCartDialog] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const hasItems = cart.length > 0;
  const isElectrician = user?.role === 'electrician';

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = () => {
    const storedNotifications = localStorage.getItem('notifications');
    if (storedNotifications) {
      const allNotifications = JSON.parse(storedNotifications);
      // Сортируем по дате (новые первые) и берём первые 3
      const sorted = allNotifications.sort((a: Notification, b: Notification) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(sorted.slice(0, 3));
    }
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'order_created':
        return 'ShoppingBag';
      case 'order_status_changed':
        return 'CheckCircle';
      case 'order_assigned':
        return 'UserCheck';
      case 'payment_received':
        return 'CreditCard';
      case 'executor_on_way':
        return 'Navigation';
      case 'executor_arrived':
        return 'MapPin';
      case 'phone_access':
        return 'Phone';
      default:
        return 'Info';
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (notification.orderId) {
      navigate('/orders', { state: { orderId: notification.orderId } });
    } else {
      navigate('/notifications');
    }
  };

  const handleNewRequest = () => {
    if (hasItems && !isElectrician) {
      setShowClearCartDialog(true);
    } else {
      navigate('/products');
    }
  };

  const handleClearAndNavigate = () => {
    clearCart();
    setShowClearCartDialog(false);
    navigate('/products');
  };

  const handleContinueWithCart = () => {
    setShowClearCartDialog(false);
    navigate('/products');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-20">
      <PageHeader />
      
      <div className="w-full mx-auto">
        <PageNavigation onContactClick={() => setShowContactModal(true)} />

        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6 py-6 space-y-6">

        {hasItems && !isElectrician && (
          <Card className="p-6 bg-gradient-to-r from-red-500 to-red-600 shadow-lg hover:shadow-xl transition-all cursor-pointer" onClick={() => navigate('/cart')}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="PlayCircle" size={32} className="text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white mb-1">Продолжить</h2>
                <p className="text-sm text-red-100">Список задач ({cart.length})</p>
              </div>
            </div>
          </Card>
        )}

        {isElectrician ? (
          <Card className="p-6 bg-gradient-to-r from-blue-500 to-indigo-600 shadow-lg hover:shadow-xl transition-all cursor-pointer" onClick={() => navigate('/executor-profile-settings')}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="User" size={32} className="text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white mb-1">Профиль</h2>
                <p className="text-sm text-blue-100">Настройки и статистика</p>
              </div>
            </div>
          </Card>
        ) : null}
        
        <Card className="p-6 bg-white shadow-lg hover:shadow-xl transition-all cursor-pointer hidden" onClick={() => navigate('/orders')}>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Icon name="Mail" size={32} className="text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800 mb-1">{isElectrician ? 'Мои заказы' : 'Мои заявки'}</h2>
              <p className="text-sm text-gray-600">{isElectrician ? 'Назначенные мне работы' : 'История и статусы'}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white shadow-lg hover:shadow-xl transition-all cursor-pointer" onClick={handleNewRequest}>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Icon name="Plus" size={32} className="text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800 mb-1">{isElectrician ? 'Рассчитать стоимость' : 'Новая заявка'}</h2>
              <p className="text-sm text-gray-600">Услуги электрика</p>
            </div>
          </div>
        </Card>

        {/* Для мастера: кнопка синхронизации с Google Calendar, для админа: админка */}
        {isElectrician ? (
          <Card 
            className="p-6 bg-white shadow-lg hover:shadow-xl transition-all cursor-pointer" 
            onClick={() => navigate('/executor-profile')}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Calendar" size={32} className="text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800 mb-1">
                  Синхронизация с Google Calendar
                </h2>
                <p className="text-sm text-gray-600">
                  Синхронизировать все заявки с календарём
                </p>
              </div>
            </div>
          </Card>
        ) : user?.role === 'admin' ? (
          <Card 
            className="p-6 bg-white shadow-lg hover:shadow-xl transition-all cursor-pointer" 
            onClick={() => navigate('/admin-panel')}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Settings" size={32} className="text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800 mb-1">
                  Админка
                </h2>
                <p className="text-sm text-gray-600">
                  Панель управления
                </p>
              </div>
            </div>
          </Card>
        ) : null}

        {/* Карточка профиля клиента */}
        {user && user.role === 'client' && (
          <Card className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-blue-200">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                <Icon name="User" size={32} className="text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800">Добро пожаловать!</h2>
                <p className="text-sm text-muted-foreground">Клиент сервиса</p>
                {user.phone && (
                  <div className="flex items-center gap-2 text-sm text-blue-600 mt-1">
                    <Icon name="Phone" size={14} />
                    <span>{user.phone}</span>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/profile');
                }}
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-100"
                title="Перейти в профиль"
              >
                <Icon name="ChevronRight" size={24} />
              </Button>
            </div>
          </Card>
        )}

        {/* Notifications section */}
        {notifications.length > 0 ? (
          <div className="space-y-2">
            {notifications.map((notification) => (
              <Card
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                  notification.read
                    ? 'bg-white'
                    : (notification as any).priority === 'high'
                    ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-purple-300 border-2 shadow-lg'
                    : 'bg-white border-blue-200 border-2'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-full flex-shrink-0 ${
                    notification.read 
                      ? 'bg-gray-100' 
                      : (notification as any).priority === 'high'
                      ? 'bg-gradient-to-br from-purple-100 to-blue-100'
                      : 'bg-blue-100'
                  }`}>
                    <Icon 
                      name={getIcon(notification.type)} 
                      size={20} 
                      className={notification.read ? 'text-gray-600' : 'text-primary'} 
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`font-medium ${notification.read ? 'text-gray-700' : 'text-gray-900'}`}>
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(notification.createdAt).toLocaleString('ru-RU')}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
            <Button
              variant="outline"
              className="w-full mt-2"
              onClick={() => navigate('/notifications')}
            >
              Прочитать все
            </Button>
          </div>
        ) : (
          <Card
            className="p-4 cursor-pointer transition-all hover:shadow-md bg-white"
            onClick={() => navigate('/notifications')}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full flex-shrink-0 bg-blue-100">
                <Icon name="Bell" size={20} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-medium text-gray-900">Уведомления</h4>
                </div>
                <p className="text-sm text-gray-600 mt-1">Важные сообщения о ваших заявках</p>
              </div>
            </div>
          </Card>
        )}

        <Card className="p-6 bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200">
          <h3 className="font-semibold text-lg mb-3">
            О нас
          </h3>
          <p className="text-sm text-gray-700 mb-3">
            БАЛТСЕТЬ <sup className="text-xs text-primary">³⁹</sup> — профессиональные электромонтажные работы в Калининграде и области
          </p>
          <p className="text-sm text-gray-600 flex items-center gap-2 mb-4">
            <Icon name="Clock" size={16} className="text-orange-600" />
            Работаем: Пн-Вс, 10:00 - 18:00
          </p>
          
          <div className="flex items-center gap-3 pt-3 border-t border-amber-200">
            <a
              href="https://t.me/konigelectric"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center p-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105"
              title="Telegram"
            >
              <Icon name="Send" size={20} />
            </a>
            
            <a
              href="https://vk.com/im?sel=-23524557"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center p-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105"
              title="ВКонтакте"
            >
              <Icon name="MessageCircle" size={20} />
            </a>
            
            <a
              href="tel:+74012520725"
              className="flex-1 flex items-center justify-center p-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105"
              title="Позвонить"
            >
              <Icon name="Phone" size={20} />
            </a>
          </div>
        </Card>
        </div>
      </div>

      <BottomNavigation />
      <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
      
      <AlertDialog open={showClearCartDialog} onOpenChange={setShowClearCartDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Очистить список услуг?</AlertDialogTitle>
            <AlertDialogDescription>
              У вас уже есть выбранные услуги ({cart.length} шт.). Хотите очистить список и начать заново или продолжить с текущим списком?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={handleContinueWithCart}
              className="bg-green-600 hover:bg-green-700"
            >
              Продолжить с текущим списком
            </AlertDialogAction>
            <AlertDialogAction 
              onClick={handleClearAndNavigate}
              className="bg-red-600 hover:bg-red-700"
            >
              Очистить и начать заново
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}