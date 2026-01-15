import Icon from '@/components/ui/icon';

export default function CompanyInfo() {
  return (
    <div className="space-y-3 mb-4">
      <div className="flex items-start gap-2">
        <Icon name="MapPin" size={18} className="text-blue-600 mt-0.5" />
        <div>
          <div className="font-medium text-gray-900">Калининград</div>
        </div>
      </div>
      
      <div>
        <div className="text-sm text-gray-600 mb-1">Области выезда</div>
        <div className="text-sm text-gray-800">Калининград, Гурьевск, Холмогоровка</div>
      </div>
      
      <div>
        <div className="text-sm text-gray-600 mb-1">ИНН: 100399033920</div>
      </div>
      
      <div>
        <div className="text-sm text-gray-600 mb-1">Телефон</div>
        <a href="tel:+74012520725" className="text-sm text-gray-800 hover:text-blue-600 transition-colors">
          +7 (4012) 52-07-25
        </a>
      </div>

      <div>
        <div className="text-sm text-gray-600 mb-1">Email</div>
        <a href="mailto:electro.me@yandex.ru" className="text-sm text-gray-800 hover:text-blue-600 transition-colors">
          electro.me@yandex.ru
        </a>
      </div>

      <div>
        <div className="text-sm font-semibold text-gray-900">БАЛТСЕТЬ | Услуги электрика ³⁹</div>
      </div>
    </div>
  );
}

