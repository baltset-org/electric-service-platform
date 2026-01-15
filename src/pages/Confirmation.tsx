import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';

const Confirmation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showConfetti, setShowConfetti] = useState(false);

  // Получаем ID заказа из state (если передан)
  const orderId = location.state?.newOrderId;

  useEffect(() => {
    // Запускаем конфетти при загрузке
    if (!showConfetti) {
      setShowConfetti(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [showConfetti]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8 text-center space-y-6 animate-fadeIn">
        <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center shadow-lg">
          <Icon name="CheckCircle" size={56} className="text-white" />
        </div>

        <div className="space-y-3">
          <h1 className="font-bold text-3xl text-gray-800">Спасибо за заявку!</h1>
          <p className="text-gray-600 text-lg">
            Мы получили вашу заявку и скоро свяжемся с вами для уточнения деталей.
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-center gap-2 text-green-700">
            <Icon name="Clock" size={20} />
            <span className="font-semibold">Ожидайте звонка</span>
          </div>
          <p className="text-sm text-green-600">
            Наш специалист свяжется с вами в течение 15-30 минут в рабочее время
          </p>
        </div>

        {orderId && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-700">
              Номер заявки: <span className="font-mono font-bold">{orderId.slice(0, 8)}</span>
            </p>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <a
            href="https://t.me/konigelectric"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button className="w-full h-14 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold text-lg shadow-lg">
              <Icon name="Send" size={24} className="mr-2" />
              Telegram
              <span className="ml-2 text-sm opacity-90">Быстрая связь</span>
            </Button>
          </a>

          <Button
            variant="ghost"
            className="w-full"
            onClick={() => navigate('/')}
          >
            <Icon name="Home" size={18} className="mr-2" />
            На главную
          </Button>
        </div>

        <div className="pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-2">Контакт для связи:</p>
          <a href="tel:+74012520725" className="text-blue-600 font-semibold text-lg hover:underline">
            +7 (4012) 52-07-25
          </a>
        </div>
      </Card>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Confirmation;
