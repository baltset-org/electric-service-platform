import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { Notification } from '@/types/notification';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import CompanyInfo from '@/components/CompanyInfo';

export default function Contact() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = () => {
    const storedNotifications = localStorage.getItem('notifications');
    if (storedNotifications) {
      setNotifications(JSON.parse(storedNotifications));
    }
  };

  const markAsRead = (id: string) => {
    const updated = notifications.map(n => 
      n.id === id ? { ...n, read: true } : n
    );
    setNotifications(updated);
    localStorage.setItem('notifications', JSON.stringify(updated));
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    if (notification.orderId) {
      navigate('/orders', { state: { orderId: notification.orderId } });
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
      case 'system':
        return 'Info';
      default:
        return 'Info';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
      <PageHeader />
      
      {/* Виджет Yandex */}
      <div className="absolute right-4 z-50" style={{top: '3px'}}>
        <div
          className="w-[150px] h-[50px] cursor-pointer bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-1"
          onClick={() => window.open('https://baltset.ru/rating', '_blank')}
          title="Открыть страницу отзывов"
        >
          <iframe 
            src="https://yandex.ru/sprav/widget/rating-badge/159261695633?type=rating" 
            width="150" 
            height="50" 
            frameBorder="0"
            style={{ border: 'none', overflow: 'hidden' }}
          ></iframe>
        </div>
      </div>
      
      <PageNavigation />

      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3">
        <div className="py-4 space-y-4">
          {/* Desktop version - 2 columns */}
          <div className="hidden md:block">
            <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-8">
              {/* Left column - Contact cards */}
              <div className="space-y-4 md:order-1 order-2">
          <Card className="p-0 overflow-hidden">
            <a
              href="tel:+74012520725"
              className="flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Phone" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-semibold">Позвонить</p>
                <p className="text-sm opacity-90">+7 (4012) 52-07-25</p>
              </div>
            </a>
          </Card>

          <Card className="p-0 overflow-hidden">
            <a
              href="https://t.me/konigelectric"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Send" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-semibold">Telegram</p>
                <p className="text-sm opacity-90">Быстрая связь</p>
              </div>
            </a>
          </Card>

          <Card className="p-4 bg-gray-50 border-2 border-gray-200">
            <CompanyInfo />
          </Card>

          <Card className="p-0 overflow-hidden">
            <a
              href="https://vk.com/im?sel=-23524557"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="MessageCircle" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-semibold">ВКонтакте</p>
                <p className="text-sm opacity-90">Написать сообщение</p>
              </div>
            </a>
          </Card>

          <Card className="p-0 overflow-hidden hidden">
            <a
              href="https://yandex.ru/maps/org/159261695633"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Icon name="Star" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-semibold">Отзывы</p>
                <p className="text-sm opacity-90">Оцените нашу работу</p>
              </div>
            </a>
          </Card>

                <Card className="p-0 overflow-hidden">
                  <button
                    onClick={() => window.open('https://vk.com/konig_electric', '_blank', 'noopener,noreferrer')}
                    className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white transition-all duration-300 hover:scale-[1.02] w-full text-left"
                  >
                    <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <Icon name="Image" size={24} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">Портфолио</p>
                      <p className="text-sm opacity-90">Наши работы</p>
                    </div>
                  </button>
                </Card>

                {/* Notifications section - only on mobile */}
                {notifications.length > 0 && (
                  <div className="mt-6 md:hidden">
                    <h3 className="text-lg font-semibold mb-3 text-gray-800">Уведомления</h3>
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
                              : 'bg-blue-50 border-blue-200 border-2'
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
                    </div>
                  </div>
                )}
              </div>

              {/* Right column - Yandex Reviews Widget */}
              <div className="relative md:order-2 order-1">
                <div style={{height:'600px', overflow:'hidden', position:'relative', borderRadius:'16px', boxShadow:'0 10px 40px rgba(0,0,0,0.1)'}}>
                  <iframe 
                    title="Яндекс Отзывы" 
                    style={{width:'100%', height:'100%', border:'none', borderRadius:'16px', boxSizing:'border-box'}} 
                    src="https://yandex.ru/maps-reviews-widget/159261695633?comments"
                  />
                  {/* Hide the Yandex link text */}
                  <div
                    style={{
                      position:'absolute',
                      bottom:0,
                      left:0,
                      right:0,
                      height:'60px',
                      background:'white',
                      borderRadius:'0 0 16px 16px',
                      zIndex:10
                    }}
                  />
                </div>
                
                {/* Telegram button overlaying the bottom */}
                <button
                  onClick={() => {
                    const telegramUrl = 'https://t.me/baltset39';
                    if (telegramUrl) window.open(telegramUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="absolute bottom-0 left-0 right-0 bg-gray-800 text-white py-4 px-6 font-bold text-center rounded-b-2xl hover:bg-gray-700 transition-colors z-20"
                  style={{borderRadius:'0 0 16px 16px'}}
                >
                  Присоединяйтесь в Telegram
                </button>
              </div>
            </div>
          </div>

          {/* Mobile version - original stacked layout */}
          <div className="md:hidden space-y-4">
            <Card className="p-0 overflow-hidden">
              <a
                href="tel:+74012520725"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white transition-all duration-300 hover:scale-[1.02]"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon name="Phone" size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">Позвонить</p>
                  <p className="text-sm opacity-90">+7 (4012) 52-07-25</p>
                </div>
              </a>
            </Card>

            <Card className="p-0 overflow-hidden">
              <a
                href="https://t.me/konigelectric"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all duration-300 hover:scale-[1.02]"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon name="Send" size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">Telegram</p>
                  <p className="text-sm opacity-90">Быстрая связь</p>
                </div>
              </a>
            </Card>

            {/* Карточка CompanyInfo на мобильной версии */}
            <Card className="p-4 bg-gray-50 border-2 border-gray-200">
              <CompanyInfo />
            </Card>

            {/* Информационные карточки */}
            <div className="space-y-3">
              {/* Карточка 1: О компании - полная ширина */}
              <button
                onClick={() => window.location.href = '/about'}
                className="group relative w-full bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 rounded-2xl p-5 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] text-left"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md flex-shrink-0">
                    <Icon name="Info" size={28} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-gray-900 mb-1">О компании</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">Узнайте о нашей команде и почему выбирают нас</p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <Icon name="ArrowRight" size={20} className="text-blue-600" />
                  </div>
                </div>
              </button>

            </div>

            <Card className="p-0 overflow-hidden">
              <a
                href="https://vk.com/im?sel=-23524557"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white transition-all duration-300 hover:scale-[1.02]"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon name="MessageCircle" size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">ВКонтакте</p>
                  <p className="text-sm opacity-90">Написать сообщение</p>
                </div>
              </a>
            </Card>

            <Card className="p-0 overflow-hidden hidden md:block">
              <a
                href="https://yandex.ru/maps/org/159261695633"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white transition-all duration-300 hover:scale-[1.02]"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon name="Star" size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">Отзывы</p>
                  <p className="text-sm opacity-90">Оцените нашу работу</p>
                </div>
              </a>
            </Card>

            <Card className="p-0 overflow-hidden">
              <button
                onClick={() => window.open('https://vk.com/konig_electric', '_blank', 'noopener,noreferrer')}
                className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white transition-all duration-300 hover:scale-[1.02] w-full text-left"
              >
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Icon name="Image" size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">Портфолио</p>
                  <p className="text-sm opacity-90">Наши работы</p>
                </div>
              </button>
            </Card>
          </div>
        </div>
      </div>
      
      <BottomNavigation />
    </div>
  );
}