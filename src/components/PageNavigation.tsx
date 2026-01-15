import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import Icon from '@/components/ui/icon';
import { useNotifications } from '@/hooks/useNotifications';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import LoginModal from '@/components/auth/LoginModal';
import PasswordModal from '@/components/auth/PasswordModal';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface PageNavigationProps {
  onContactClick?: () => void;
  showContinueButton?: boolean;
  onContinueClick?: () => void;
}

export default function PageNavigation({ onContactClick, showContinueButton = false, onContinueClick }: PageNavigationProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart } = useCart();
  const { user, isAuthenticated, updateUser, logout } = useAuth();
  const permissions = usePermissions();
  const { unreadCount } = useNotifications();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  const handleProfileClick = () => {
    if (user?.role === 'electrician') {
      navigate('/executor-profile');
    } else if (user?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/profile');
    }
  };
  
  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'admin':
        return { text: 'Администратор', color: 'bg-red-100 text-red-800' };
      case 'electrician':
        return { text: 'Электрик', color: 'bg-blue-100 text-blue-800' };
      default:
        return { text: 'Пользователь', color: 'bg-gray-100 text-gray-800' };
    }
  };
  const isCheckoutPage = location.pathname === '/checkout';
  const isCartPage = location.pathname === '/cart';
  const isProductsPage = location.pathname === '/products';
  const isAllOrdersPage = location.pathname === '/all-orders';
  const isOrdersPage = location.pathname === '/orders';
  const isHomePage = location.pathname === '/home' || location.pathname === '/';
  const hasItems = cart.length > 0;
  
  const handleActiveToggle = (checked: boolean) => {
    updateUser({ isActive: checked });
  };
  
  const isElectrician = user?.role === 'electrician';

  const seoPages = [
    { title: 'УЗНАЙТЕ О НАШЕЙ КОМАНДЕ', path: '/contact' },
    { title: 'УСЛУГИ ЭЛЕКТРИКА', path: '/products', hasSubmenu: true },
    { title: 'ЭЛЕКТРОМОНТАЖНЫЕ РАБОТЫ', path: 'https://baltset.ru/elektromontazh-v-kvartire', isExternal: true },
  ];

  return (
    <div className="bg-white shadow-lg w-full sticky top-0 z-40">
      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3">
        <div className="flex items-center justify-between w-full gap-2 py-3">
      <div className="flex items-center gap-1 flex-nowrap overflow-x-auto">
        {/* Home button - always visible for non-electricians */}
        {!isAllOrdersPage && !isElectrician && (
          <Button 
            variant="ghost"
            className="h-10 px-2 whitespace-nowrap flex-shrink-0"
            onClick={() => navigate('/home')}
            title="Главная"
          >
            <Icon name="Zap" size={20} />
          </Button>
        )}
        
        {/* Services button - separate from home */}
        {!isAllOrdersPage && !isElectrician && (
          <Button 
            variant="ghost"
            className="h-10 text-sm px-3 whitespace-nowrap flex-shrink-0"
            onClick={() => navigate('/products')}
            title="Услуги электрика"
          >
            Услуги электрика
          </Button>
        )}
        
        {/* Для мастера: иконка молнии для профиля и текст "Заказы" */}
        {isElectrician && (
          <>
            {/* Иконка молнии для перехода в профиль */}
            <Button 
              variant="ghost"
              className="h-10 text-sm px-3 whitespace-nowrap flex-shrink-0"
              onClick={() => navigate('/executor-profile')}
              title="Профиль"
            >
              <Icon name="Zap" size={20} />
            </Button>
            {/* Кнопка "Заказы" для перехода на /all-orders */}
            <Button 
              variant="ghost"
              className="h-10 text-sm px-3 whitespace-nowrap flex-shrink-0"
              onClick={() => navigate('/all-orders')}
              title="Заказы"
            >
              Заказы
            </Button>
          </>
        )}
        {!isAllOrdersPage && ((showContinueButton && isProductsPage) || (hasItems && !isElectrician && !isCheckoutPage && !isCartPage)) && (
          <Button 
            variant="ghost"
            className="h-10 text-sm px-3 text-[#EF4444] font-semibold relative whitespace-nowrap flex-shrink-0"
            onClick={() => {
              if (onContinueClick) {
                onContinueClick();
              } else {
                window.location.href = '/checkout';
              }
            }}
            title="Далее"
          >
            Далее
          </Button>
        )}
        {cartCount > 0 && isCartPage && !isElectrician && (
          <Button 
            variant="ghost"
            className="h-10 text-sm px-3 text-[#EF4444] font-semibold relative whitespace-nowrap flex-shrink-0"
            onClick={() => navigate('/checkout')}
            title="Далее"
          >
            Далее
          </Button>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Профиль пользователя */}
        {isAuthenticated && user ? (
          <div className="flex items-center gap-2">
            <button 
              onClick={handleProfileClick}
              className="flex items-center gap-2 hover:bg-gray-50 rounded-md px-2 py-1 transition-colors group"
              title="Перейти в личный кабинет"
            >
              <Icon name="User" size={16} className="text-gray-600 group-hover:text-primary transition-colors" />
            </button>
            <Button
              size="sm"
              variant="ghost"
              onClick={logout}
              title="Выйти"
              className="h-6 w-6 p-0"
            >
              <Icon name="LogOut" size={14} />
            </Button>
          </div>
        ) : null}
        
        {isElectrician && !isCheckoutPage && !isCartPage && (
          <button 
            className="h-10 text-sm px-3 hover:bg-gray-100 rounded-md transition-colors flex items-center gap-2 cursor-pointer"
            onClick={() => handleActiveToggle(!user?.isActive)}
            title="Переключить статус"
          >
            <span className={`text-xs font-medium ${user?.isActive ? 'text-green-700' : 'text-gray-600'}`}>
              {user?.isActive ? 'Работаю' : 'Не работаю'}
            </span>
            <Switch 
              checked={user?.isActive || false}
              onCheckedChange={handleActiveToggle}
              className="data-[state=checked]:bg-green-500"
              onClick={(e) => e.stopPropagation()}
            />
          </button>
        )}
        {isAuthenticated ? (
          user?.role === 'admin' ? (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/admin-panel')}
              title="Админ-панель"
              className="relative flex-shrink-0"
            >
              <Icon name="Settings" size={20} />
            </Button>
          ) : (
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  title="Меню"
                  className="h-10 w-10 relative"
                >
                  <Icon name="Menu" size={24} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 bg-slate-800 text-white border-slate-700">
                <SheetHeader>
                  <SheetTitle className="text-left text-white text-lg font-bold">
                    Меню
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    Навигационное меню с каталогом страниц
                  </SheetDescription>
                </SheetHeader>
                <nav className="mt-8 flex flex-col gap-2">
                  {seoPages.map((page) => (
                    <button
                      key={page.path}
                      onClick={() => {
                        if (page.isExternal) {
                          window.open(page.path, '_blank', 'noopener,noreferrer');
                        } else {
                          navigate(page.path);
                        }
                        setIsMenuOpen(false);
                      }}
                      className="text-left py-4 px-4 hover:bg-slate-700 rounded-md transition-colors border-b border-slate-700 text-white font-medium text-sm"
                    >
                      {page.title}
                      {page.hasSubmenu && (
                        <Icon name="ChevronDown" size={16} className="inline ml-2" />
                      )}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      navigate('/notifications');
                      setIsMenuOpen(false);
                    }}
                    className="text-left py-4 px-4 hover:bg-slate-700 rounded-md transition-colors border-b border-slate-700 text-white font-medium text-sm relative"
                  >
                    Уведомления
                    {unreadCount > 0 && (
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </nav>

                {/* Telegram Link Button */}
                <div className="mt-4">
                  <Card className="p-0 overflow-hidden bg-transparent border-0 shadow-none">
                    <a
                      href="https://t.me/konigelectric"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all duration-300 hover:scale-[1.02] rounded-lg"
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
                </div>

                {/* Отзывы Button - только для клиентов (не для мастеров) */}
                {user?.role !== 'electrician' && (
                  <div className="mt-3">
                    <button
                      onClick={() => {
                        window.open('https://baltset.ru/rating', '_blank', 'noopener,noreferrer');
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center gap-4 p-4 w-full bg-slate-700 hover:bg-slate-600 text-white transition-all duration-300 rounded-lg"
                    >
                      <div className="w-12 h-12 bg-slate-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <Icon name="Star" size={24} />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-semibold">Отзывы</p>
                        <p className="text-sm opacity-90">Наши отзывы</p>
                      </div>
                    </button>
                  </div>
                )}

                {/* Location Info Card */}
                <div className="mt-4">
                  <Card className="p-4 bg-gray-50 border-2 border-gray-200">
                    <div className="flex items-center gap-3 mb-3">
                      <Icon name="MapPin" size={24} className="text-blue-600" />
                      <h3 className="font-semibold text-gray-800">Мы в Калининграде</h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      Работаем по всему городу и области
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      🕐 Пн-Сб: 10:00 - 18:00
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Воскресенье — выходной
                    </p>
                  </Card>
                </div>
              </SheetContent>
            </Sheet>
          )
        ) : (
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                title="Меню"
                className="h-10 w-10 flex-shrink-0"
              >
                <Icon name="Menu" size={24} />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 bg-slate-800 text-white border-slate-700">
              <SheetHeader>
                <SheetTitle className="text-left text-white text-lg font-bold">
                  Меню
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Навигационное меню с каталогом страниц
                </SheetDescription>
              </SheetHeader>
              <nav className="mt-8 flex flex-col gap-2">
                {seoPages.map((page) => (
                  <button
                    key={page.path}
                    onClick={() => {
                      if (page.isExternal) {
                        window.open(page.path, '_blank', 'noopener,noreferrer');
                      } else {
                        navigate(page.path);
                      }
                      setIsMenuOpen(false);
                    }}
                    className="text-left py-4 px-4 hover:bg-slate-700 rounded-md transition-colors border-b border-slate-700 text-white font-medium text-sm"
                  >
                    {page.title}
                    {page.hasSubmenu && (
                      <Icon name="ChevronDown" size={16} className="inline ml-2" />
                    )}
                  </button>
                ))}
              </nav>

              {/* Telegram Link Button */}
              <div className="mt-4">
                <Card className="p-0 overflow-hidden bg-transparent border-0 shadow-none">
                  <a
                    href="https://t.me/konigelectric"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all duration-300 hover:scale-[1.02] rounded-lg"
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
              </div>


              {/* Calculator Banner */}
              <div className="mt-4">
                <a 
                  href="https://baltset.ru/calc/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg p-4 text-white hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
                >
                  <div className="text-center">
                    <div className="font-bold text-lg mb-1">РАССЧЁТ СТОИМОСТИ</div>
                    <div className="text-sm opacity-90">Бесплатная консультация</div>
                  <div className="text-xs opacity-80 mt-1">1 час осмотра бесплатно</div>
                </div>
              </a>
            </div>

            {/* Login Button - под Calculator Banner */}
            <div className="mt-4">
              <Button
                onClick={() => {
                  setShowPasswordModal(true);
                  setIsMenuOpen(false);
                }}
                className="w-full bg-white/95 backdrop-blur-sm text-gray-800 hover:bg-white shadow-lg"
              >
                <Icon name="LogIn" size={18} className="mr-2" />
                Войти
              </Button>
            </div>
            </SheetContent>
          </Sheet>
        )}
      </div>
        </div>
      </div>

      {/* Login Modals */}
      <PasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={() => {
          setShowPasswordModal(false);
          setShowLoginModal(true);
        }}
      />
      <LoginModal 
        open={showLoginModal} 
        onClose={() => setShowLoginModal(false)} 
      />
    </div>
  );
}