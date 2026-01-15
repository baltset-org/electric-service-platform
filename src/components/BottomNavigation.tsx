import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '@/components/ui/icon';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MASTER_VISIT_ID } from '@/types/electrical';

const BottomNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart } = useCart();
  const { user } = useAuth();
  const [showEmptyDialog, setShowEmptyDialog] = useState(false);

  const isActive = (path: string) => location.pathname === path;
  const isAdmin = user?.role === 'admin';

  // Count actual services (excluding master visit, auto-cable, and cable meters)
  const servicesCount = cart
    .filter(item => 
      item.product.id !== MASTER_VISIT_ID && 
      item.product.id !== 'auto-cable-wiring' &&
      !item.product.id.includes('cable') // Exclude all cable-related services
    )
    .reduce((sum, item) => sum + item.quantity, 0);

  const handleOrdersClick = () => {
    // Все пользователи (включая админов) переходят на корзину
    navigate('/cart');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-50">
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto flex justify-around items-center">
          <button
            onClick={() => {
              navigate('/electrical');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
              isActive('/electrical') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            <Icon name="Home" size={24} />
            <span className="text-xs">Главная</span>
          </button>

          <button
            onClick={() => {
              navigate('/products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
              isActive('/products') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            <Icon name="ShoppingBag" size={24} />
            <span className="text-xs">Услуги</span>
          </button>

          <button
            onClick={handleOrdersClick}
            className={`flex flex-col items-center gap-1 py-2 px-3 relative md:flex-row ${
              isActive('/cart') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            <div className="relative">
              <Icon name="FileText" size={24} />
              {servicesCount > 0 && (
                <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-md">
                  {servicesCount}
                </div>
              )}
            </div>
            <span className="text-xs">Все задачи</span>
          </button>

          <button
            onClick={() => {
              if (isAdmin) {
                navigate('/admin-panel');
              } else {
                navigate('/contact');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
              isActive('/contact') || isActive('/admin-panel') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            <Icon name="User" size={24} />
            <span className="text-xs">{isAdmin ? 'Админка' : 'Контакты'}</span>
          </button>
        </div>
      </div>

      <Dialog open={showEmptyDialog} onOpenChange={setShowEmptyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-gray-900">Услуги ещё не выбраны</DialogTitle>
            <DialogDescription className="text-sm text-gray-600 leading-relaxed">
              Ваша корзина пока пуста. Давайте подберём для вас подходящие услуги!
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 mt-4">
            <Button
              onClick={() => {
                setShowEmptyDialog(false);
                navigate('/products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full"
            >
              <Icon name="ShoppingBag" size={18} className="mr-2" />
              Список услуг
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowEmptyDialog(false)}
              className="w-full"
            >
              Закрыть
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BottomNavigation;
