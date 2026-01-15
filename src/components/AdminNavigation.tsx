import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';

export default function AdminNavigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="bg-white shadow-lg p-4 w-full">
      <div className="flex items-center justify-between max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-0 md:px-4 lg:px-6">
        <div className="flex items-center gap-1 flex-nowrap overflow-x-auto">
          <Button 
            variant="ghost" 
            className="h-10 px-2 whitespace-nowrap flex-shrink-0"
            onClick={() => navigate('/admin-panel')}
            title="Главная"
          >
            <Icon name="Zap" size={20} />
          </Button>

          <Button 
            variant="ghost"
            className="h-10 text-sm px-3 whitespace-nowrap flex-shrink-0"
            onClick={() => navigate('/products')}
            title="Услуги электрика"
          >
            Услуги электрика
          </Button>

          <Button 
            variant={isActive('/admin-users') ? 'default' : 'ghost'}
            className="h-10 text-sm px-3 whitespace-nowrap"
            onClick={() => navigate('/admin-users')}
            title="Пользователи"
          >
            Пользователи
          </Button>

          <Button 
            variant={isActive('/seo-builder') ? 'default' : 'ghost'}
            className="h-10 text-sm px-3 whitespace-nowrap"
            onClick={() => navigate('/seo-builder')}
            title="SEO Страницы"
          >
            <Icon name="Search" size={16} className="mr-1" />
            SEO
          </Button>
        </div>
        
        <div className="flex items-center gap-3 flex-shrink-0">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate('/admin-panel')}
            title="Админ-панель"
            className="h-10 w-10 relative flex-shrink-0"
          >
            <Icon name="Settings" size={20} />
          </Button>
        </div>
      </div>
    </div>
  );
}
