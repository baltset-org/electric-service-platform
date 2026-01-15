import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import PageHeader from '@/components/PageHeader';
import BottomNavigation from '@/components/BottomNavigation';
import { imageService } from '@/services/imageService';

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)';

const About = () => {
  const navigate = useNavigate();
  const [phoneNumber] = useState('+7 (4012) 52-07-25');
  const [backgroundImageUrl, setBackgroundImageUrl] = useState('');

  useEffect(() => {
    // Загружаем фоновое изображение из imageService (то же что в PageHeader)
    const loadBackgroundImage = async () => {
      try {
        const savedUrl = await imageService.loadImage();
        if (savedUrl) {
          setBackgroundImageUrl(savedUrl);
        }
      } catch (error) {
        console.log('Error loading background image, using gradient');
      }
    };
    loadBackgroundImage();
  }, []);

  return (
    <>
      <div className="min-h-screen relative">
        {/* Background with blur effect - gradient fallback */}
        <div 
          className="fixed inset-0 bg-cover bg-center bg-no-repeat"
          style={{ 
            background: backgroundImageUrl ? `url(${backgroundImageUrl})` : DEFAULT_GRADIENT,
            backgroundSize: 'cover',
            filter: 'blur(8px)',
            transform: 'scale(1.1)',
            zIndex: -2
          }}
        />
        <PageHeader />
        <div className="relative z-0">
          {/* Hero Section */}
          <div className="relative px-4 pt-8 pb-12">
            {/* Фоновое изображение (то же что в PageHeader) */}
            <div 
              className="absolute inset-0 z-0 pointer-events-none"
              style={{
                backgroundImage: `url(${backgroundImageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: 0.3
              }}
            />
            {/* Сочная заливка для читаемости текста */}
            <div 
              className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600"
              style={{ zIndex: 1 }}
            />
            <div className="relative z-10">
              {/* Header with Logo and Phone */}
              <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto mb-8 flex items-center justify-between">
                <button
                  onClick={() => navigate('/electrical')}
                  className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <span className="text-2xl md:text-2xl font-bold text-white text-left whitespace-nowrap">
                    <span className="hidden md:inline">БАЛТСЕТЬ | Услуги электрика ³⁹</span>
                    <span className="md:hidden">БАЛТСЕТЬ | Услуги электрика ³⁹</span>
                  </span>
                </button>
                <div className="hidden md:block">
                  <a href={`tel:+${phoneNumber.replace(/\D/g, '')}`} className="text-white hover:text-blue-200">
                    <Icon name="Phone" size={28} />
                  </a>
                </div>
              </div>

              {/* CTA Badge */}
              <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto mb-6 flex items-center gap-3">
                <a href={`tel:+${phoneNumber.replace(/\D/g, '')}`} className="text-white hover:text-blue-200 md:hidden">
                  <Icon name="Phone" size={28} />
                </a>
                <button 
                  onClick={() => navigate('/products')}
                  className="inline-block bg-transparent border-2 border-white text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg hover:bg-white/20 transition-all cursor-pointer flex-1 md:flex-none"
                >
                  Узнайте цену за 2 минуты
                </button>
              </div>

              {/* Hero Title */}
              <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto space-y-6">
                <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight">
                  Услуги профессиональных электриков. Честные цены в Калининграде!
                </h1>
                <p className="text-lg text-blue-100">
                  Устали от неожиданных доплат? Боитесь доверить работу мастерам без репутации? Рассчитайте точную стоимость работ онлайн или закажите профессиональные услуги проверенных специалистов с гарантией качества.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us Section */}
        <div className="bg-white py-12 px-6 relative z-20 w-full pb-12 mb-0">
          <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
            <h2 className="text-2xl md:text-4xl font-bold text-center text-gray-900 mb-4">
              Почему выбирают нас
            </h2>
            <p className="text-center text-gray-600 mb-12">
              Мы решаем все проблемы за Вас!
            </p>

            <div className="space-y-6">
              {/* Feature 1 */}
              <div className="bg-blue-50 border-blue-100 rounded-lg p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-blue-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Calculator" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Фиксированные цены
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Узнайте точную стоимость работ за 2 минуты без звонков. Никаких неожиданных доплат — цена фиксируется до начала работ.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-blue-100 text-blue-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        Цена = Итог
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="bg-purple-50 border-purple-100 rounded-lg p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Users" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Проверенные мастера
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Все электрики имеют сертификаты, допуски и опыт от 5 лет. Портфолио выполненных работ и реальные отзывы клиентов.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-purple-100 text-purple-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        <Icon name="Award" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                        Сертифицированы
                      </span>
                      <span className="px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-purple-100 text-purple-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                        <Icon name="Briefcase" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                        Опыт 5+ лет
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="bg-green-50 border-green-100 rounded-lg p-6 md:p-8 lg:p-10">
                <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
                  <div className="w-14 h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-green-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon name="Shield" size={28} className="text-white md:!w-8 md:!h-8 lg:!w-10 lg:!h-10" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-2 md:mb-3 lg:mb-4">
                      Гарантия на все работы
                    </h3>
                    <p className="text-sm md:text-base lg:text-lg text-gray-700 mb-3 md:mb-4 lg:mb-5">
                      Официальная гарантия 24 месяца на выполненные работы. Мы уверены в качестве и отвечаем за результат.
                    </p>
                    <div className="inline-block px-3 py-1 md:px-4 md:py-1.5 lg:px-5 lg:py-2 bg-green-100 text-green-700 text-xs md:text-sm lg:text-base rounded-full font-medium">
                      <Icon name="FileText" size={14} className="inline mr-1 md:!w-4 md:!h-4 lg:!w-5 lg:!h-5" />
                      Договор и акт по запросу
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="relative px-4 pt-8 pb-12">
          {/* Фоновое изображение (то же что в PageHeader) */}
          <div 
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              backgroundImage: `url(${backgroundImageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              opacity: 0.3
            }}
          />
          {/* Сочная заливка для читаемости текста */}
          <div 
            className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600"
            style={{ zIndex: 1 }}
          />
          <div className="relative z-10">
            <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Icon name="Phone" size={40} className="text-white" />
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Остались вопросы?
              </h2>
              <p className="text-lg text-blue-100 mb-8">
                Позвоните нам или оставьте заявку на сайте — перезвоним в течение 30 минут и ответим на все вопросы, либо согласуем дату для осмотра
              </p>
              
              <div className="space-y-4 max-w-md mx-auto">
                <Button
                  size="lg"
                  onClick={() => window.location.href = `tel:${phoneNumber.replace(/\D/g, '')}`}
                  className="w-full h-14 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white text-lg font-bold rounded-xl shadow-lg"
                >
                  <Icon name="Phone" size={20} className="mr-2" />
                  {phoneNumber}
                </Button>
                
                <Button
                  size="lg"
                  onClick={() => navigate('/products')}
                  variant="outline"
                  className="w-full h-14 bg-white hover:bg-gray-100 text-blue-600 hover:text-blue-700 text-lg font-bold rounded-xl border-2 border-white"
                >
                  Оставить заявку
                </Button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-6 mt-12 text-white">
                <div>
                  <div className="text-3xl md:text-4xl font-bold mb-2">2 500+</div>
                  <div className="text-sm text-blue-200">Выполненных заказов</div>
                </div>
                <div>
                  <div className="text-3xl md:text-4xl font-bold mb-2">5+</div>
                  <div className="text-sm text-blue-200">Лет опыта</div>
                </div>
                <div>
                  <div className="text-3xl md:text-4xl font-bold mb-2">5.0</div>
                  <div className="text-sm text-blue-200">Рейтинг на Яндексе</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white py-8 px-4 border-t border-gray-200">
          <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
            {/* Reviews Section */}
            <div className="mb-8">
              {/* Mobile version - only mobile layout */}
              <div className="mt-4 animate-fadeIn">
                {/* Контейнер с двумя колонками */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2 max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
                  {/* Левая колонка - Map */}
                  <div>
                    <div className="bg-gray-100 rounded-xl h-48 mb-4 flex items-center justify-center overflow-hidden pointer-events-none">
                      <iframe
                        src="https://yandex.ru/map-widget/v1/?ll=20.508530%2C54.710162&z=11&l=map&pt=20.508530,54.710162"
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        style={{ borderRadius: '0.75rem', pointerEvents: 'none' }}
                        title="Калининград на карте"
                        scrolling="no"
                        allowFullScreen={false}
                      />
                    </div>
                    
                    <div className="space-y-3 mb-4">
                      <div className="flex items-start gap-2">
                        <Icon name="MapPin" size={18} className="text-blue-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-gray-900">Калининград</div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="font-semibold text-gray-900 mb-2">Области выезда</div>
                        <div className="text-gray-600">Калининград, Гурьевск, Холмогоровка</div>
                      </div>
                      
                      <div className="space-y-2 text-sm text-gray-600 pt-3 border-t border-gray-200">
                        <div>ИНН: 100399033920</div>
                        <div className="flex items-center gap-2 font-medium text-blue-600">
                          <Icon name="Phone" size={16} />
                          <a href="tel:+74012520725" className="hover:underline">{phoneNumber}</a>
                        </div>
                        <div className="pt-2 border-t border-gray-200">
                          <div className="font-medium text-gray-900">БАЛТСЕТЬ | Услуги электрика ³⁹</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Правая колонка - Яндекс отзывы */}
                  <div className="relative" style={{marginBottom: '80px'}}>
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
                      className="absolute left-0 right-0 bg-gray-800 text-white py-4 px-6 font-bold text-center rounded-b-2xl hover:bg-gray-700 transition-colors z-20"
                      style={{bottom: '0px', borderRadius:'0 0 16px 16px'}}
                    >
                      Присоединяйтесь в Telegram
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Navigation */}
            <BottomNavigation />
          </div>
        </div>
      </div>
    </>
  );
};

export default About;

