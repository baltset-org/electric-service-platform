import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Icon from '@/components/ui/icon';
import { useAuth } from '@/contexts/AuthContext';
import { imageService } from '@/services/imageService';

interface AdminHeaderProps {
  imageUrl?: string;
}

export default function AdminHeader({ imageUrl = '/app/assets/main_kld.jpg' }: AdminHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentImageUrl, setCurrentImageUrl] = useState(imageUrl);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  // Загрузка сохраненного изображения из сервера при монтировании
  useEffect(() => {
    const loadImage = async () => {
      try {
        const savedUrl = await imageService.loadImage();
        if (savedUrl) {
          setCurrentImageUrl(savedUrl);
        }
      } catch (error) {
        console.log('Error loading saved image, using default');
      }
    };
    loadImage();
  }, [imageUrl]);

  const getRoleBadge = (role: string) => {
    const badges = {
      client: { text: 'Клиент', color: 'bg-blue-100 text-blue-700' },
      electrician: { text: 'Электрик', color: 'bg-green-100 text-green-700' },
      admin: { text: 'Администратор', color: 'bg-purple-100 text-purple-700' },
      owner: { text: 'Владелец', color: 'bg-red-100 text-red-700' }
    };
    return badges[role as keyof typeof badges] || badges.client;
  };

  const handleProfileClick = () => {
    navigate('/admin-panel');
  };

  const handleImageUpdate = async () => {
    if (newImageUrl.trim()) {
      let processedUrl = newImageUrl.trim();
      
      // Convert Yandex Disk share link to direct download link
      if (processedUrl.includes('disk.yandex.ru') || processedUrl.includes('yadi.sk')) {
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
      console.log('Изображение успешно сохранено на сервере');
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
        console.log('Файл загружен и сохранен на сервере');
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

  return (
    <div className="relative w-full">
      <img 
        src={currentImageUrl}
        alt="Калининград"
        className="w-full h-[200px] md:h-[300px] object-cover"
      />
      
      {/* Admin image edit button */}
      {user?.role === 'admin' && (
        <div className="absolute bottom-4 left-4">
          {isEditingImage ? (
            <div className="flex flex-col gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
              <div className="flex items-center gap-2">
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
                  disabled={uploadingFile}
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
              <div className="flex items-center gap-2">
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
              size="sm"
              onClick={() => setIsEditingImage(true)}
              className="bg-white/95 hover:bg-white text-gray-700"
            >
              <Icon name="Image" size={14} className="mr-2" />
              Изменить изображение
            </Button>
          )}
        </div>
      )}
      
      <div className="absolute top-4 right-4">
        {user && (
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg">
            <button 
              onClick={handleProfileClick}
              className="flex items-center gap-2 hover:bg-gray-50 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors group"
              title="Админ-панель"
            >
              <div className="relative">
                <Icon name="Shield" size={18} className="text-purple-600 group-hover:text-purple-700 transition-colors" />
                <Icon name="ChevronRight" size={12} className="absolute -right-1 -bottom-1 text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div>
                <div className="text-sm font-semibold group-hover:text-purple-700 transition-colors">{user.name}</div>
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
        )}
      </div>
    </div>
  );
}
