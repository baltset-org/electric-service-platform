import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';

export default function MasterRegisterButton() {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <div
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        className="relative"
      >
        {/* Текст при наведении */}
        <div
          className={`absolute right-16 top-1/2 -translate-y-1/2 bg-white shadow-lg rounded-lg px-4 py-2 whitespace-nowrap transition-all duration-300 ${
            isExpanded ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4 pointer-events-none'
          }`}
        >
          <div className="text-sm font-semibold text-gray-800">Станьте нашим специалистом</div>
          <div className="text-xs text-gray-500">Получайте заказы каждый день</div>
        </div>

        {/* Кнопка */}
        <Button
          onClick={() => navigate('/profi')}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xl hover:shadow-2xl transition-all duration-300 rounded-full w-14 h-14 p-0 flex items-center justify-center group"
          title="Регистрация специалиста"
        >
          <Icon 
            name="Wrench" 
            size={24} 
            className="group-hover:rotate-12 transition-transform duration-300" 
          />
        </Button>

        {/* Пульсирующее кольцо */}
        <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-20" />
      </div>
    </div>
  );
}
