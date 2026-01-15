import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '@/components/ui/icon';

const AdminBottomNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const handleNavigate = (path: string) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-50">
      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto flex justify-around items-center">
        <button
          onClick={() => handleNavigate('/home')}
          className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
            isActive('/home') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
          }`}
          title="Главная панель"
        >
          <Icon name="Home" size={24} />
          <span className="text-xs">Главная</span>
        </button>

        <button
          onClick={() => handleNavigate('/admin-services')}
          className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
            isActive('/admin-services') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
          }`}
          title="Услуги"
        >
          <Icon name="Wrench" size={24} />
          <span className="text-xs">Услуги</span>
        </button>

        <button
          onClick={() => handleNavigate('/all-orders')}
          className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
            isActive('/all-orders') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
          }`}
          title="Все заказы"
        >
          <Icon name="ShoppingCart" size={24} />
          <span className="text-xs">Заказы</span>
        </button>

        <button
          onClick={() => handleNavigate('/seo-builder')}
          className={`flex flex-col items-center gap-1 py-2 px-3 md:flex-row ${
            isActive('/seo-builder') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
          }`}
          title="SEO страницы"
        >
          <Icon name="FileText" size={24} />
          <span className="text-xs">SEO</span>
        </button>
      </div>
    </div>
  );
};

export default AdminBottomNavigation;
