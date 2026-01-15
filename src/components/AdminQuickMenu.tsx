import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Plus, FileText, Package, ShoppingCart, Users, X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface QuickAction {
  icon: React.ReactNode;
  label: string;
  description: string;
  action: () => void;
  color: string;
}

export default function AdminQuickMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const quickActions: QuickAction[] = [
    {
      icon: <Package size={24} />,
      label: 'Товары и услуги',
      description: 'Управление товарами и услугами',
      action: () => {
        navigate('/admin-products');
        setIsOpen(false);
      },
      color: 'from-green-500 to-green-600',
    },
    {
      icon: <Users size={24} />,
      label: 'Пользователи',
      description: 'Управление пользователями',
      action: () => {
        navigate('/admin-users');
        setIsOpen(false);
      },
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: <ShoppingCart size={24} />,
      label: 'Все заказы',
      description: 'Посмотреть заказы клиентов',
      action: () => {
        navigate('/all-orders');
        setIsOpen(false);
      },
      color: 'from-red-500 to-red-600',
    },
    {
      icon: <FileText size={24} />,
      label: 'Конструктор страниц',
      description: 'Создать и управлять страницами',
      action: () => {
        navigate('/page-builder');
        setIsOpen(false);
      },
      color: 'from-cyan-500 to-cyan-600',
    },
    {
      icon: <Search size={24} />,
      label: 'SEO Страницы',
      description: 'Оптимизированные страницы для поисковиков',
      action: () => {
        navigate('/seo-builder');
        setIsOpen(false);
      },
      color: 'from-emerald-500 to-emerald-600',
    },
    {
      icon: <Users size={24} />,
      label: 'Исполнители',
      description: 'Управление мастерами',
      action: () => {
        navigate('/admin-executors');
        setIsOpen(false);
      },
      color: 'from-purple-500 to-purple-600',
    },
    {
      icon: <FileText size={24} />,
      label: 'Админ-панель',
      description: 'Главная панель администратора',
      action: () => {
        navigate('/admin-panel');
        setIsOpen(false);
      },
      color: 'from-orange-500 to-orange-600',
    },
  ];

  return (
    <>
      {/* Кнопка бургер-меню */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg"
      >
        <Menu size={20} />
        <span className="font-semibold">Быстрые действия</span>
      </button>

      {/* Модальное окно с действиями */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <Card className="max-w-2xl w-full max-h-[80vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-2xl flex items-center justify-between z-10">
              <div>
                <h2 className="text-2xl font-bold">⚡ Быстрые действия</h2>
                <p className="text-blue-100 text-sm mt-1">Создайте контент одним кликом</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-3">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.action}
                  className="w-full text-left group"
                >
                  <div className="flex items-center gap-4 p-4 bg-gradient-to-r hover:from-gray-50 hover:to-blue-50 rounded-xl border-2 border-transparent hover:border-blue-200 transition-all duration-200 hover:shadow-md">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-200`}>
                      {action.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-800 group-hover:text-blue-600 transition-colors">
                        {action.label}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {action.description}
                      </p>
                    </div>
                    <div className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      →
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-6 bg-gray-50 rounded-b-2xl border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  <p className="font-semibold mb-1">💡 Подсказка:</p>
                  <p>Страницы автоматически используют дизайн сайта</p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    navigate('/admin-panel');
                    setIsOpen(false);
                  }}
                  className="border-blue-300 text-blue-600 hover:bg-blue-50"
                >
                  Админ-панель
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
