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
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

interface SeoPage {
  id: string;
  title: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  content: any;
  status: 'draft' | 'published';
  publishedAt?: string;
  created_at: string;
  updated_at: string;
}

export default function SeoPageBuilder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [pages, setPages] = useState<SeoPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<SeoPage | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    metaTitle: '',
    metaDescription: '',
    keywords: '',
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
      const { data, error } = await supabase
        .from('seo_pages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      setPages(data || []);
    } catch (error) {
      console.error('Ошибка загрузки страниц:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось загрузить страницы. Убедитесь, что таблица seo_pages создана в Supabase.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingPage(null);
    setShowPreview(false);
    setFormData({
      title: '',
      slug: '',
      metaTitle: '',
      metaDescription: '',
      keywords: '',
      content: '',
      status: 'draft',
    });
  };

  const handleEdit = (page: SeoPage) => {
    setIsCreating(true);
    setEditingPage(page);
    setShowPreview(false);
    setFormData({
      title: page.title,
      slug: page.slug,
      metaTitle: page.metaTitle || '',
      metaDescription: page.metaDescription || '',
      keywords: page.keywords || '',
      content: typeof page.content === 'string' ? page.content : JSON.stringify(page.content, null, 2),
      status: page.status,
    });
  };

  const handleSave = async () => {
    if (!formData.title || !formData.slug) {
      toast({
        title: "Ошибка",
        description: "Заполните обязательные поля: Заголовок и URL",
        variant: "destructive"
      });
      return;
    }

    try {
      const payload = {
        title: formData.title,
        slug: formData.slug,
        metaTitle: formData.metaTitle || formData.title,
        metaDescription: formData.metaDescription,
        keywords: formData.keywords,
        content: formData.content,
        status: formData.status,
        publishedAt: formData.status === 'published' && !editingPage?.publishedAt ? new Date().toISOString() : editingPage?.publishedAt
      };

      let result;
      if (editingPage) {
        result = await supabase
          .from('seo_pages')
          .update(payload)
          .eq('id', editingPage.id);
      } else {
        result = await supabase
          .from('seo_pages')
          .insert([payload]);
      }

      if (result.error) throw result.error;

      toast({
        title: "Успешно",
        description: editingPage ? "Страница обновлена" : "Страница создана",
      });
      setIsCreating(false);
      setEditingPage(null);
      fetchPages();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось сохранить страницу. Убедитесь, что таблица seo_pages создана в Supabase.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Вы уверены, что хотите удалить эту страницу?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('seo_pages')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Успешно",
        description: "Страница удалена",
      });
      fetchPages();
    } catch (error) {
      console.error('Ошибка удаления:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось удалить страницу",
        variant: "destructive"
      });
    }
  };

  const generateSlug = (title: string) => {
    const translit: { [key: string]: string } = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
      'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
      'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
      'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
      'я': 'ya'
    };

    return title
      .toLowerCase()
      .split('')
      .map(char => translit[char] || char)
      .join('')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleTitleChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      title: value,
      // Автоматически обновляем slug только если он пустой или совпадает с предыдущей транслитерацией
      slug: !editingPage && (!prev.slug || prev.slug === generateSlug(prev.title)) 
        ? generateSlug(value) 
        : prev.slug
    }));
  };

  // Вставка HTML-тегов в контент
  const insertTag = (tag: string, sample: string = '') => {
    const textarea = document.getElementById('content') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = formData.content.substring(start, end);
    const content = selectedText || sample;
    
    let insertion = '';
    switch(tag) {
      case 'h2':
        insertion = `<h2>${content || 'Подзаголовок'}</h2>`;
        break;
      case 'h3':
        insertion = `<h3>${content || 'Подзаголовок 3'}</h3>`;
        break;
      case 'p':
        insertion = `<p>${content || 'Параграф текста'}</p>`;
        break;
      case 'bold':
        insertion = `<strong>${content || 'жирный текст'}</strong>`;
        break;
      case 'italic':
        insertion = `<em>${content || 'курсив'}</em>`;
        break;
      case 'ul':
        insertion = `<ul>\n  <li>${content || 'Элемент списка 1'}</li>\n  <li>Элемент списка 2</li>\n</ul>`;
        break;
      case 'ol':
        insertion = `<ol>\n  <li>${content || 'Элемент списка 1'}</li>\n  <li>Элемент списка 2</li>\n</ol>`;
        break;
      case 'link':
        insertion = `<a href="#">${content || 'текст ссылки'}</a>`;
        break;
      case 'img':
        insertion = `<img src="/path/to/image.jpg" alt="${content || 'описание изображения'}" class="w-full rounded-lg my-4" />`;
        break;
      case 'div':
        insertion = `<div class="my-4 p-4 bg-gray-50 rounded-lg">\n  ${content || 'Содержимое блока'}\n</div>`;
        break;
      default:
        insertion = content;
    }

    const newContent = 
      formData.content.substring(0, start) + 
      insertion + 
      formData.content.substring(end);
    
    setFormData(prev => ({ ...prev, content: newContent }));
    
    // Возвращаем фокус и устанавливаем курсор
    setTimeout(() => {
      textarea.focus();
      const newPosition = start + insertion.length;
      textarea.setSelectionRange(newPosition, newPosition);
    }, 0);
  };

  const filteredPages = pages.filter(page =>
    page.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    page.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <Icon name="Loader2" size={48} className="animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <PageHeader />
      
      <div className="px-4 pt-6 pb-24 max-w-4xl mx-auto">
        {/* Заголовок */}
        <div className="mb-6">
          <button
            onClick={() => {
              if (isCreating) {
                setIsCreating(false);
                setShowPreview(false);
              } else {
                navigate(-1);
              }
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <Icon name="ArrowLeft" size={20} />
            <span className="text-sm font-medium">Назад</span>
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                SEO Страницы
              </h1>
              <p className="text-gray-600 mt-1">
                Создавайте и редактируйте страницы для продвижения
              </p>
            </div>
            {!isCreating && (
              <Button
                onClick={handleCreate}
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
              >
                <Icon name="Plus" size={20} className="mr-2" />
                Создать
              </Button>
            )}
          </div>
        </div>

        {isCreating ? (
          /* Форма создания/редактирования */
          <Card className="p-6 md:p-8 bg-white shadow-xl">
            <div className="space-y-6">
              {/* Переключатель Preview */}
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">
                  {editingPage ? 'Редактирование страницы' : 'Новая страница'}
                </h2>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="preview">Предпросмотр</Label>
                    <Switch
                      id="preview"
                      checked={showPreview}
                      onCheckedChange={setShowPreview}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="status">Опубликовать</Label>
                    <Switch
                      id="status"
                      checked={formData.status === 'published'}
                      onCheckedChange={(checked) =>
                        setFormData(prev => ({ ...prev, status: checked ? 'published' : 'draft' }))
                      }
                    />
                  </div>
                </div>
              </div>

              {!showPreview ? (
                /* Форма */
                <>
                  {/* Основная информация */}
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <Icon name="Info" size={20} className="text-blue-600 mt-0.5" />
                      <div className="text-sm text-blue-900">
                        <p className="font-semibold mb-1">Совет по SEO:</p>
                        <ul className="space-y-1 text-blue-800">
                          <li>• Заголовок должен содержать ключевые слова</li>
                          <li>• Описание - до 160 символов</li>
                          <li>• URL должен быть коротким и понятным</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <div>
                      <Label htmlFor="title" className="text-base font-semibold">
                        Заголовок страницы (H1) *
                      </Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        placeholder="Например: Услуги электрика в Калининграде"
                        className="mt-2 text-lg"
                      />
                    </div>

                    <div>
                      <Label htmlFor="slug" className="text-base font-semibold">
                        URL (slug) *
                      </Label>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm text-gray-500">/seo/</span>
                        <Input
                          id="slug"
                          value={formData.slug}
                          onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                          placeholder="uslugi-elektrika-kaliningrad"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="metaTitle" className="text-base font-semibold">
                        SEO Title (для поисковиков)
                      </Label>
                      <Input
                        id="metaTitle"
                        value={formData.metaTitle}
                        onChange={(e) => setFormData(prev => ({ ...prev, metaTitle: e.target.value }))}
                        placeholder="Оставьте пустым, чтобы использовать заголовок страницы"
                        className="mt-2"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {formData.metaTitle.length || formData.title.length} символов (рекомендуется 50-60)
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="metaDescription" className="text-base font-semibold">
                        SEO Description (для поисковиков)
                      </Label>
                      <Textarea
                        id="metaDescription"
                        value={formData.metaDescription}
                        onChange={(e) => setFormData(prev => ({ ...prev, metaDescription: e.target.value }))}
                        placeholder="Краткое описание страницы для поисковых систем"
                        className="mt-2"
                        rows={3}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {formData.metaDescription.length} символов (рекомендуется 150-160)
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="keywords" className="text-base font-semibold">
                        Ключевые слова
                      </Label>
                      <Input
                        id="keywords"
                        value={formData.keywords}
                        onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
                        placeholder="электрик калининград, услуги электрика, вызов мастера"
                        className="mt-2"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Разделяйте запятыми
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="content" className="text-base font-semibold">
                        Контент страницы (HTML или текст)
                      </Label>
                      
                      {/* Панель инструментов */}
                      <div className="mt-2 mb-2 p-2 bg-gray-100 border border-gray-300 rounded-lg flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => insertTag('h2')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-semibold"
                          title="Заголовок H2"
                        >
                          H2
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('h3')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-semibold"
                          title="Заголовок H3"
                        >
                          H3
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('p')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Параграф"
                        >
                          <Icon name="Type" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('bold')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-bold"
                          title="Жирный"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('italic')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm italic"
                          title="Курсив"
                        >
                          I
                        </button>
                        <div className="w-px bg-gray-300 mx-1"></div>
                        <button
                          type="button"
                          onClick={() => insertTag('ul')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Маркированный список"
                        >
                          <Icon name="List" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('ol')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Нумерованный список"
                        >
                          <Icon name="ListOrdered" size={16} />
                        </button>
                        <div className="w-px bg-gray-300 mx-1"></div>
                        <button
                          type="button"
                          onClick={() => insertTag('link')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Ссылка"
                        >
                          <Icon name="Link" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTag('img')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Изображение"
                        >
                          <Icon name="Image" size={16} />
                        </button>
                        <div className="w-px bg-gray-300 mx-1"></div>
                        <button
                          type="button"
                          onClick={() => insertTag('div')}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm"
                          title="Блок DIV"
                        >
                          <Icon name="Square" size={16} />
                        </button>
                      </div>

                      <Textarea
                        id="content"
                        value={formData.content}
                        onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                        placeholder="<h2>Подзаголовок</h2>&#10;<p>Текст параграфа...</p>"
                        className="font-mono text-sm"
                        rows={15}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Используйте кнопки панели инструментов для быстрой вставки HTML-тегов
                      </p>
                    </div>
                  </div>

                  {/* Кнопки */}
                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <Button
                      onClick={handleSave}
                      className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                    >
                      <Icon name="Save" size={20} className="mr-2" />
                      {editingPage ? 'Сохранить изменения' : 'Создать страницу'}
                    </Button>
                    <Button
                      onClick={() => {
                        setIsCreating(false);
                        setShowPreview(false);
                      }}
                      variant="outline"
                    >
                      Отмена
                    </Button>
                  </div>
                </>
              ) : (
                /* Предпросмотр */
                <div className="border-2 border-gray-200 rounded-xl p-6 bg-gray-50">
                  <div className="bg-white rounded-lg p-6 md:p-8 shadow-sm">
                    {/* Breadcrumbs */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
                      <span>Главная</span>
                      <Icon name="ChevronRight" size={14} />
                      <span className="text-gray-900">{formData.title}</span>
                    </div>

                    {/* Title */}
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                      {formData.title || 'Заголовок страницы'}
                    </h1>

                    {/* Meta info */}
                    {formData.status === 'published' && (
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200">
                        <Icon name="Calendar" size={16} />
                        <span>{new Date().toLocaleDateString('ru-RU', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</span>
                      </div>
                    )}

                    {/* Content */}
                    <div 
                      className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700"
                      dangerouslySetInnerHTML={{ __html: formData.content || '<p>Контент появится здесь...</p>' }}
                    />

                    {/* CTA */}
                    <div className="mt-8 pt-8 border-t border-gray-200">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-3">
                          Готовы начать?
                        </h3>
                        <p className="text-gray-600 mb-4">
                          Закажите услугу прямо сейчас
                        </p>
                        <Button className="bg-gradient-to-r from-blue-600 to-indigo-600">
                          <Icon name="ShoppingCart" size={20} className="mr-2" />
                          Выбрать услугу
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>
        ) : (
          /* Список страниц */
          <>
            {/* Поиск */}
            <div className="mb-6">
              <div className="relative">
                <Icon name="Search" size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск по названию или URL..."
                  className="pl-10"
                />
              </div>
            </div>

            {/* Статистика */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <Card className="p-4 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <Icon name="FileText" size={24} className="text-green-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{pages.length}</div>
                    <div className="text-sm text-gray-600">Всего страниц</div>
                  </div>
                </div>
              </Card>
              <Card className="p-4 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Icon name="CheckCircle" size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {pages.filter(p => p.status === 'published').length}
                    </div>
                    <div className="text-sm text-gray-600">Опубликовано</div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Список */}
            <div className="space-y-4">
              {filteredPages.length === 0 ? (
                <Card className="p-12 bg-white text-center">
                  <Icon name="FileText" size={48} className="text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">
                    {searchQuery ? 'Страницы не найдены' : 'Пока нет созданных страниц'}
                  </p>
                  {!searchQuery && (
                    <Button
                      onClick={handleCreate}
                      variant="outline"
                      className="mt-4"
                    >
                      Создать первую страницу
                    </Button>
                  )}
                </Card>
              ) : (
                filteredPages.map((page) => (
                  <Card key={page.id} className="p-6 bg-white hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-bold text-gray-900">{page.title}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            page.status === 'published'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {page.status === 'published' ? 'Опубликовано' : 'Черновик'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                          <Icon name="Link" size={14} />
                          <span className="font-mono">/seo/{page.slug}</span>
                        </div>

                        {page.metaDescription && (
                          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                            {page.metaDescription}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Icon name="Calendar" size={12} />
                            <span>{new Date(page.created_at).toLocaleDateString('ru-RU')}</span>
                          </div>
                          {page.publishedAt && (
                            <div className="flex items-center gap-1">
                              <Icon name="Eye" size={12} />
                              <span>Опубликовано {new Date(page.publishedAt).toLocaleDateString('ru-RU')}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          onClick={() => window.open(`/seo/${page.slug}`, '_blank')}
                          variant="outline"
                          size="sm"
                        >
                          <Icon name="ExternalLink" size={16} />
                        </Button>
                        <Button
                          onClick={() => handleEdit(page)}
                          variant="outline"
                          size="sm"
                        >
                          <Icon name="Edit" size={16} />
                        </Button>
                        <Button
                          onClick={() => handleDelete(page.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                        >
                          <Icon name="Trash2" size={16} />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}
      </div>

      <BottomNavigation />
    </div>
  );
}
