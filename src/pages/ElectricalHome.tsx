import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/PageHeader';
import BottomNavigation from '@/components/BottomNavigation';
import OrdersPreview from '@/components/OrdersPreview';
import CompanyInfo from '@/components/CompanyInfo';
import ExitIntentPopup from '@/components/ExitIntentPopup';
import DiscountTimer from '@/components/DiscountTimer';
import SurveyDialog from '@/components/products/SurveyDialog';
import { trackPageView } from '@/utils/analytics';
import { useCart } from '@/contexts/CartContext';
import { PRODUCTS } from '@/types/electrical';
import { getInitialContainers } from '@/components/products/initialContainers';
import { toast } from '@/hooks/use-toast';

export default function ElectricalHome() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [showSurveyDialog, setShowSurveyDialog] = useState(false);
  
  const handleAddToCartFromSurvey = (switchCount: number, outletCount: number) => {
    try {
      // Валидация входных данных
      const safeSwitchCount = Math.max(0, Math.min(999, Math.floor(switchCount || 0)));
      const safeOutletCount = Math.max(0, Math.min(999, Math.floor(outletCount || 0)));

      if (safeSwitchCount === 0 && safeOutletCount === 0) {
        toast({
          title: 'Ошибка',
          description: 'Выберите хотя бы одну услугу',
          variant: 'destructive'
        });
        return;
      }

      // Логика добавления в корзину из SurveyDialog
      // Используем контейнеры для правильного добавления услуг
      const containers = getInitialContainers();
      
      // Находим контейнер для выключателей
      const switchContainer = containers.find(c => c.productId === 'sw-install');
      if (switchContainer && safeSwitchCount > 0) {
        // Находим опцию "Добавить выключатель"
        const switchOption = switchContainer.options.find(opt => opt.id === 'move-switch-alt');
        if (switchOption && switchOption.price && switchOption.price > 0) {
          // Находим базовый продукт
          const baseProduct = PRODUCTS.find(p => p.id === 'chandelier-1');
          if (baseProduct) {
            const virtualProduct = {
              ...baseProduct,
              id: `${switchContainer.productId}-${switchOption.id}`,
              name: switchOption.name || 'Добавить выключатель',
              description: switchOption.description || switchOption.name || '',
              priceInstallOnly: Math.max(0, switchOption.price),
              priceWithWiring: Math.max(0, switchOption.price),
              options: []
            };
            addToCart(virtualProduct, safeSwitchCount, 'install-only', []);
          }
        }
      }
      
      // Находим контейнер для розеток
      const outletContainer = containers.find(c => c.productId === 'out-install');
      if (outletContainer && safeOutletCount > 0) {
        // Находим опцию "Добавить розетку"
        const outletOption = outletContainer.options.find(opt => opt.id === 'add-outlet');
        if (outletOption && outletOption.price && outletOption.price > 0) {
          // Находим базовый продукт
          const baseProduct = PRODUCTS.find(p => p.id === 'chandelier-1');
          if (baseProduct) {
            const virtualProduct = {
              ...baseProduct,
              id: `${outletContainer.productId}-${outletOption.id}`,
              name: outletOption.name || 'Добавить розетку',
              description: outletOption.description || outletOption.name || '',
              priceInstallOnly: Math.max(0, outletOption.price),
              priceWithWiring: Math.max(0, outletOption.price),
              options: []
            };
            addToCart(virtualProduct, safeOutletCount, 'install-only', []);
          }
        }
      }
      
      navigate('/products');
    } catch (error) {
      console.error('Error adding items to cart from survey:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось добавить услуги. Попробуйте еще раз.',
        variant: 'destructive'
      });
    }
  };

  // Трекинг просмотра страницы
  useEffect(() => {
    trackPageView('electrical_home');
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <ExitIntentPopup />
      
      <div className="w-full pb-24">
        <PageHeader />
        
        <div className="max-w-md mx-auto px-6 space-y-6 mt-6">
          <div className="text-center space-y-2 w-full">
            <h1 className="text-3xl font-bold">
              УСЛУГИ <span className="text-[#FF8C00]">ЭЛЕКТРИКА</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              БАЛТСЕТЬ | Услуги электрика — смета за 2 минуты
            </p>
          </div>

          <Card
            className="p-4 hover:shadow-md transition-all cursor-pointer border-2 hover:border-primary/50 bg-transparent border-gray-300"
            onClick={() => navigate('/products')}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon name="Wrench" size={24} className="text-[#FF8C00]" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-base">Выбрать услугу</h3>
                <p className="text-sm text-muted-foreground">Электромонтажные работы для квартиры</p>
              </div>
              <Icon name="ChevronRight" size={24} className="text-muted-foreground" />
            </div>
          </Card>

          {/* Telegram Button */}
          <Button
            size="lg"
            onClick={() => window.open('https://t.me/konigelectric', '_blank')}
            className="w-full h-16 bg-gradient-to-br from-[#0088cc] via-[#229ED9] to-[#0088cc] hover:from-[#0077b5] hover:via-[#1e8bc3] hover:to-[#0077b5] text-white font-bold text-lg shadow-2xl rounded-xl transition-all transform hover:scale-[1.02] hover:shadow-[0_10px_30px_rgba(0,136,204,0.4)] relative overflow-hidden group"
          >
            {/* Telegram pattern background */}
            <div className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity">
              <div className="absolute inset-0" style={{
                backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)',
                backgroundSize: '20px 20px'
              }}></div>
            </div>
            
            {/* Telegram icon and text */}
            <div className="relative z-10 flex items-center justify-center gap-3">
              {/* Telegram logo style icon */}
              <div className="relative">
                <svg 
                  className="w-7 h-7 text-white" 
                  viewBox="0 0 24 24" 
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161l-1.936 9.126c-.146.659-.537.818-1.084.508l-3-2.208-1.447 1.394c-.14.18-.357.296-.6.29-.006 0-.006 0-.012 0l.213-3.054 5.561-5.022c.242-.214-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z"/>
                </svg>
              </div>
              <span className="font-bold tracking-wide">Написать в Telegram</span>
            </div>
            
            {/* Shine effect on hover */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
          </Button>

          {/* CTA Button */}
          <button 
            onClick={() => setShowSurveyDialog(true)}
            className="w-full inline-block bg-transparent border-2 border-transparent text-gray-700 px-6 py-3 rounded-full text-sm font-semibold hover:bg-gray-100 transition-all cursor-pointer whitespace-nowrap"
          >
            Сколько стоит заменить электропроводку? ⚡️
          </button>

          {/* Orders Preview */}
          <OrdersPreview currentUserId={user?.id} currentUserPhone={user?.phone} />
          
          {/* Google Reviews Widget */}
          <Card className="p-0 overflow-hidden border-2 border-gray-200">
            <div className="ti-widget-container ti-col-2 p-4" style={{ alignItems: 'flex-start', minHeight: '238px' }}>
              <div className="mb-3">
                <p className="text-sm font-semibold text-gray-900">Отлично на основании 21 отзывов</p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-yellow-500">★★★★★</span>
                  <span className="text-xs text-gray-600">Robore Voluntatis</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="border-b border-gray-200 pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-yellow-500 text-sm">★★★★★</span>
                    <p className="text-sm font-semibold text-gray-900">Robore Voluntatis</p>
                    <p className="text-xs text-gray-500">2023-08-05</p>
                  </div>
                  <p className="text-sm text-gray-700">Ребят, помойтесь перед посещением, а работа выполнена на отлично)</p>
                </div>
                <div className="border-b border-gray-200 pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-yellow-500 text-sm">★★★★★</span>
                    <p className="text-sm font-semibold text-gray-900">Даша Колмакова</p>
                    <p className="text-xs text-gray-500">2023-07-29</p>
                  </div>
                  <p className="text-sm text-gray-700">Отличный мастер, быстро все сделал, работой довольна</p>
                </div>
              </div>
            </div>
          </Card>
          
          {/* Yandex Map - статичная карта без элементов управления и маркера */}
          <Card className="p-0 overflow-hidden border-2 border-gray-200">
            <div className="h-[300px] w-full pointer-events-none">
              <iframe
                src="https://yandex.ru/map-widget/v1/?ll=20.508530%2C54.710162&z=11&l=map"
                width="100%"
                height="100%"
                frameBorder="0"
                style={{ border: 0, pointerEvents: 'none' }}
                loading="lazy"
                title="Карта Калининграда - БАЛТСЕТЬ"
                scrolling="no"
              />
            </div>
          </Card>
          
          {/* Company Info */}
          <Card className="p-4 bg-gray-50 border-2 border-gray-200">
            <CompanyInfo />
          </Card>

          {/* Разделитель перед DiscountTimer */}
          <div className="relative flex justify-center my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 px-3">
              <span className="text-xs text-gray-500 uppercase font-medium">СПЕЦИАЛЬНОЕ ПРЕДЛОЖЕНИЕ</span>
            </div>
          </div>

          {/* Discount Timer - под карточкой Company Info */}
          <DiscountTimer discountAmount={500} promoCode="FIRST500" />

          {/* Yandex Form */}
          <div className="mt-4 w-full max-w-2xl mx-auto">
            <script src="https://forms.yandex.ru/_static/embed.js"></script>
            <iframe
              src="https://forms.yandex.ru/u/68b3c777d046881e90bd63a9?iframe=1"
              frameBorder="0"
              name="ya-form-68b3c777d046881e90bd63a9"
              width="100%"
              style={{
                border: 'none',
                minHeight: '820px'
              }}
            />
          </div>
        </div>
      </div>

      <BottomNavigation />
      
      <SurveyDialog 
        open={showSurveyDialog} 
        onClose={() => setShowSurveyDialog(false)}
        onAddToCart={handleAddToCartFromSurvey}
      />
    </div>
  );
}