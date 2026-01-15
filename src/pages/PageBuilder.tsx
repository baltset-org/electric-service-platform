import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import PageHeader from '@/components/PageHeader';
import BottomNavigation from '@/components/BottomNavigation';

const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3002/api';

interface Page {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  status: 'draft' | 'published';
  heroImage?: {
    url: string;
    alt?: string;
  };
}

export default function PageBuilder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    status: 'draft' as 'draft' | 'published',
  });

  // Проверка прав доступа
  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
    }
  }, [user, navigate]);

  // Загрузка страниц
  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${PAYLOAD_API_URL}/pages?limit=100`);
      if (response.ok) {
        const data = await response.json();
        setPages(data.docs || []);
      }
    } catch (error) {
      console.error('Error fetching pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingPage(null);
    setFormData({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      status: 'draft',
    });
  };

  const handleEdit = (page: Page) => {
    setIsCreating(true);
    setEditingPage(page);
    setFormData({
      title: page.title,
      slug: page.slug,
      excerpt: page.excerpt || '',
      content: page.content,
      status: page.status,
    });
  };

  const handleSave = async () => {
    try {
      const url = editingPage
        ? `${PAYLOAD_API_URL}/pages/${editingPage.id}`
        : `${PAYLOAD_API_URL}/pages`;
      
      const method = editingPage ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setIsCreating(false);
        setEditingPage(null);
        fetchPages();
      } else {
        alert('Ошибка сохранения страницы');
      }
    } catch (error) {
      console.error('Error saving page:', error);
      alert('Ошибка сохранения страницы');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить страницу?')) return;

    try {
      const response = await fetch(`${PAYLOAD_API_URL}/pages/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchPages();
      }
    } catch (error) {
      console.error('Error deleting page:', error);
    }
  };

  const generateSlug = (title: string) => {
    const translitMap: Record<string, string> = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
      'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
      'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
      'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
      'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
    };

    return title
      .toLowerCase()
      .split('')
      .map(char => translitMap[char] || char)
      .join('')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Icon name="Loader" size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Загрузка страниц...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <PageHeader />
      
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Конструктор страниц</h1>
          {!isCreating && (
            <Button
              onClick={handleCreate}
              className="bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              <Icon name="Plus" size={18} className="mr-2" />
              Создать страницу
            </Button>
          )}
        </div>

        {isCreating ? (
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">
                  {editingPage ? 'Редактирование страницы' : 'Новая страница'}
                </h2>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingPage(null);
                  }}
                >
                  Отмена
                </Button>
              </div>

              <div>
                <Label>Заголовок страницы</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setFormData({
                      ...formData,
                      title,
                      slug: formData.slug || generateSlug(title),
                    });
                  }}
                  placeholder="Услуги электрика в Москве"
                />
              </div>

              <div>
                <Label>URL (slug)</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">/page/</span>
                  <Input
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="uslugi-elektrika-moskva"
                  />
                </div>
              </div>

              <div>
                <Label>Краткое описание</Label>
                <Textarea
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  placeholder="Краткое описание страницы (1-2 предложения)"
                  rows={2}
                />
              </div>

              <div>
                <Label>Содержимое страницы</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Основной текст страницы..."
                  rows={10}
                />
              </div>

              <div>
                <Label>Статус</Label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'draft' | 'published' })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="draft">Черновик</option>
                  <option value="published">Опубликовано</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleSave}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600"
                >
                  <Icon name="Save" size={18} className="mr-2" />
                  Сохранить
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingPage(null);
                  }}
                  className="flex-1"
                >
                  Отмена
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {pages.length === 0 ? (
              <Card className="p-8 text-center">
                <Icon name="FileText" size={64} className="text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">Нет созданных страниц</p>
                <Button onClick={handleCreate}>
                  Создать первую страницу
                </Button>
              </Card>
            ) : (
              pages.map((page) => (
                <Card key={page.id} className="p-4 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-gray-800">{page.title}</h3>
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            page.status === 'published'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {page.status === 'published' ? 'Опубликовано' : 'Черновик'}
                        </span>
                      </div>
                      <p className="text-sm text-blue-600 mb-2">/page/{page.slug}</p>
                      {page.excerpt && (
                        <p className="text-sm text-gray-600">{page.excerpt}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(page)}
                      >
                        <Icon name="Edit" size={14} className="mr-1" />
                        Редактировать
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(page.id)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Icon name="Trash2" size={14} />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Справка */}
        <Card className="mt-6 p-4 bg-blue-50 border-blue-200">
          <h3 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
            <Icon name="Info" size={18} />
            Разница между Pages и SEO Pages
          </h3>
          <div className="text-sm text-blue-800 space-y-2">
            <p>
              <strong>Pages (Страницы):</strong> Обычные страницы с простым редактором, 
              подходят для внутренних страниц, новостей, статей.
            </p>
            <p>
              <strong>SEO Pages (SEO-страницы):</strong> Полностью оптимизированные страницы 
              с мета-тегами, Open Graph, Schema.org разметкой, FAQ секциями для продвижения в Яндексе.
              Используйте для коммерческих страниц.
            </p>
          </div>
        </Card>
      </div>

      <BottomNavigation />
    </div>
  );
}
