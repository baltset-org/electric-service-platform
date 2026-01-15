import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';
import { usePromoCode } from '@/contexts/PromoCodeContext';
import { useCart } from '@/contexts/CartContext';
import { imageService } from '@/services/imageService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';

interface PageHeaderProps {
  imageUrl?: string;
}

// Используем градиент как fallback вместо отсутствующего изображения
const DEFAULT_GRADIENT = 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)';

export default function PageHeader({ imageUrl }: PageHeaderProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const { applyPromoCode, appliedPromoCode, isValidating, error: promoError, removePromoCode } = usePromoCode();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(imageUrl || '');
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const isAboutPage = location.pathname === '/about';
  const isElectricalPage = location.pathname === '/electrical';

  // Предзагрузка и кэширование изображения
  useEffect(() => {
    const preloadImage = (url: string) => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          // Сохраняем в кэш браузера только если URL валидный
          if ('caches' in window && url && (url.startsWith('http://') || url.startsWith('https://'))) {
            caches.open('image-cache').then(cache => {
              cache.put(url, new Response(img.src));
            }).catch(err => {
              console.warn('Failed to cache image:', err);
            });
          }
          resolve(url);
        };
        img.onerror = reject;
        img.src = url;
      });
    };

    const loadImage = async () => {
      try {
        setImageLoaded(false);
        const savedUrl = await imageService.loadImage();
        const urlToUse = savedUrl || imageUrl;
        
        if (urlToUse) {
          // Предзагружаем изображение
          await preloadImage(urlToUse);
          setCurrentImageUrl(urlToUse);
        }
        setImageLoaded(true);
      } catch (error) {
        console.log('Error loading saved image, using gradient fallback');
        // Используем градиент как fallback
        setCurrentImageUrl('');
        setImageLoaded(true);
      }
    };
    loadImage();
  }, [imageUrl]);

  const handleImageUpdate = async () => {
    if (newImageUrl.trim()) {
      let processedUrl = newImageUrl.trim();
      
      // Convert Yandex Disk share link to direct download link
      if (processedUrl.includes('disk.yandex.ru') || processedUrl.includes('yadi.sk')) {
        // Extract the public key from the URL
        const match = processedUrl.match(/\/i\/([A-Za-z0-9_-]+)/);
        if (match) {
          const publicKey = match[1];
          processedUrl = `https://downloader.disk.yandex.ru/preview/?size=1280x720&quality=90&public_key=${publicKey}`;
        }
      }
      
      setCurrentImageUrl(processedUrl);
      setIsEditingImage(false);
      setNewImageUrl('');
      
      // Save to server and localStorage
      await imageService.saveImage(processedUrl);
      console.log('Изображение успешно сохранено');
      alert('Изображение успешно сохранено и будет видно на всех устройствах!');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if file is an image
    if (!file.type.startsWith('image/')) {
      alert('Пожалуйста, выберите файл изображения');
      return;
    }

    setUploadingFile(true);

    try {
      // Convert to base64 and save
      const reader = new FileReader();
      reader.onloadend = async () => {
        const result = reader.result as string;
        setCurrentImageUrl(result);
        setIsEditingImage(false);
        setUploadingFile(false);
        
        // Save to server and localStorage
        await imageService.saveImage(result);
        console.log('Файл загружен и сохранен');
        alert('Изображение успешно загружено и будет видно на всех устройствах!');
      };
      reader.onerror = () => {
        alert('Ошибка при загрузке файла');
        setUploadingFile(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Ошибка при загрузке файла');
      setUploadingFile(false);
    }
  };

  const getRoleBadge = (role: string) => {
    const badges = {
      client: { text: 'Клиент', color: 'bg-blue-100 text-blue-700' },
      electrician: { text: 'Электрик', color: 'bg-green-100 text-green-700' },
      admin: { text: 'Администратор', color: 'bg-purple-100 text-purple-700' }
    };
    return badges[role as keyof typeof badges] || badges.client;
  };

  const handleProfileClick = () => {
    if (user?.role === 'electrician') {
      navigate('/executor-profile-settings');
    } else if (user?.role === 'admin') {
      navigate('/seo-builder');
    } else {
      navigate('/profile');
    }
  };

  // Calculate cart total for promo code validation
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleApplyPromoCode = async () => {
    if (!promoCode.trim()) return;

    const success = await applyPromoCode(promoCode.trim(), cartTotal);

    if (success) {
      toast({
        title: 'Промокод применён',
        description: 'Скидка будет учтена при оформлении заказа',
      });
      setPromoCode('');
      setShowPromoModal(false);
    }
  };

  return (
    <>
      {!isAboutPage && (
        <div className="relative w-full">
          {currentImageUrl ? (
            <img 
              src={currentImageUrl}
              alt="Калининград"
              className={`w-full h-[200px] md:h-[300px] object-cover md:rounded-b-none transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                setCurrentImageUrl(''); // Fallback to gradient on error
                setImageLoaded(true);
              }}
              loading="eager"
              decoding="async"
            />
          ) : (
            <div 
              className="w-full h-[200px] md:h-[300px] md:rounded-b-none"
              style={{ background: DEFAULT_GRADIENT }}
            />
          )}
          {!imageLoaded && (
            <div className="absolute inset-0 bg-gray-200 animate-pulse w-full h-[200px] md:h-[300px]" />
          )}
          
          {/* Admin image edit button */}
          {user?.role === 'admin' && (
            <div className="absolute bottom-4 left-4">
              {isEditingImage ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
                    <Input
                      type="text"
                      placeholder="URL изображения"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="w-64 h-8"
                    />
                    <Button
                      size="sm"
                      onClick={handleImageUpdate}
                      className="h-8 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <Icon name="Check" size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsEditingImage(false);
                        setNewImageUrl('');
                      }}
                      className="h-8"
                      disabled={uploadingFile}
                    >
                      <Icon name="X" size={14} />
                    </Button>
                  </div>
                  <div className="bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700 hover:text-gray-900">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                        disabled={uploadingFile}
                      />
                      <Icon name="Upload" size={14} />
                      <span>{uploadingFile ? 'Загрузка...' : 'Загрузить с устройства'}</span>
                    </label>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={() => setIsEditingImage(true)}
                  className="bg-white/95 backdrop-blur-sm text-gray-800 hover:bg-white shadow-lg"
                  size="sm"
                >
                  <Icon name="Image" size={14} className="mr-2" />
                  Изменить изображение
                </Button>
              )}
            </div>
          )}
        </div>
      )}
        
        {/* Профиль пользователя - скрываем на главной, /products и /checkout */}
        {location.pathname !== '/' && 
         location.pathname !== '/home' && 
         location.pathname !== '/electrical' && 
         location.pathname !== '/products' &&
         location.pathname !== '/checkout' &&
         !isAboutPage && 
         isAuthenticated && user && (
          <div className="absolute top-4 right-4">
            <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg">
                <button 
                  onClick={handleProfileClick}
                  className="flex items-center gap-2 hover:bg-gray-50 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors group"
                  title="Перейти в личный кабинет"
                >
                  <div className="relative">
                    <Icon name="User" size={18} className="text-gray-600 group-hover:text-primary transition-colors" />
                    <Icon name="ChevronRight" size={12} className="absolute -right-1 -bottom-1 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold group-hover:text-primary transition-colors">Мой профиль</div>
                    <div className={`text-xs px-2 py-0.5 rounded ${getRoleBadge(user.role).color}`}>
                      {getRoleBadge(user.role).text}
                    </div>
                  </div>
                </button>
              <Button
                size="sm"
                variant="ghost"
                onClick={logout}
                title="Выйти"
              >
                <Icon name="LogOut" size={16} />
              </Button>
            </div>
          </div>
        )}
        
        
      {/* Promo Code Modal */}
      <Dialog open={showPromoModal} onOpenChange={setShowPromoModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">Активация промокода</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 mt-6">
            {/* Show applied promo code if exists */}
            {appliedPromoCode && (
              <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                      <Icon name="Check" size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-green-800">{appliedPromoCode.code}</p>
                      <p className="text-sm text-green-600">
                        {appliedPromoCode.type === 'percentage'
                          ? `-${appliedPromoCode.value}%`
                          : `-${appliedPromoCode.value.toLocaleString('ru-RU')} ₽`}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      removePromoCode();
                      toast({
                        title: 'Промокод удалён',
                        description: 'Вы можете применить другой промокод',
                      });
                    }}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Icon name="X" size={16} />
                  </Button>
                </div>
              </div>
            )}

            {/* Input field */}
            {!appliedPromoCode && (
              <>
                <div className="relative">
                  <Input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    onKeyDown={(e) => e.key === 'Enter' && handleApplyPromoCode()}
                    placeholder=" "
                    className="w-full text-center text-2xl font-bold tracking-widest uppercase h-16 border-2 border-blue-200 focus:border-blue-500 rounded-xl pt-4 peer"
                    disabled={isValidating}
                  />
                  <label
                    className={`absolute left-4 transition-all duration-300 pointer-events-none ${
                      isInputFocused || promoCode
                        ? 'top-2 text-xs text-blue-600 font-medium bg-white px-2 -translate-y-0'
                        : 'top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400 peer-placeholder-shown:text-2xl'
                    }`}
                  >
                    {isInputFocused || promoCode ? 'Промокод' : 'Введите промокод'}
                  </label>
                </div>

                {/* Error message */}
                {promoError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                    <Icon name="AlertCircle" size={18} className="text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-700">{promoError}</p>
                  </div>
                )}

                <Button
                  onClick={handleApplyPromoCode}
                  disabled={!promoCode.trim() || isValidating}
                  className={`w-full h-14 text-lg font-semibold text-white shadow-xl transition-all ${
                    promoCode.trim() && !isValidating
                      ? 'bg-[#EF4444] hover:bg-[#DC2626]'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {isValidating ? (
                    <>
                      <Icon name="RefreshCw" size={20} className="mr-2 animate-spin" />
                      Проверка...
                    </>
                  ) : (
                    'Активировать'
                  )}
                </Button>
              </>
            )}

            <p className="text-sm text-gray-600 text-center">
              Скидки по промокодам применяются при оформлении заявки на сайте electro39.ru
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}