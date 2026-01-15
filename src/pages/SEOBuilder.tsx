import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import DOMPurify from 'dompurify';

import Icon from '@/components/ui/icon';
import { toast } from '@/hooks/use-toast';
import AdminHeader from '@/components/AdminHeader';
import AdminNavigation from '@/components/AdminNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import { seoAPI, type SEOPage, type SEOCategory } from '@/lib/supabase';
import { SkeletonLoader } from '@/components/ui/loading-spinner';
import NotificationSettings from '@/components/admin/NotificationSettings';
import PromoCodeManager from '@/components/admin/PromoCodeManager';

const SEOBuilder = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pages, setPages] = useState<SEOPage[]>([]);
  const [categories, setCategories] = useState<SEOCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingPage, setEditingPage] = useState<SEOPage | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'pages' | 'notifications' | 'promocodes'>('pages');
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  
  // Минимальная дистанция для свайпа (50px)
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      // Свайп влево - следующий таб
      const tabs: Array<'pages' | 'notifications' | 'promocodes'> = ['pages', 'notifications', 'promocodes'];
      const currentIndex = tabs.indexOf(activeTab);
      if (currentIndex < tabs.length - 1) {
        setActiveTab(tabs[currentIndex + 1]);
      }
    } else if (isRightSwipe) {
      // Свайп вправо - предыдущий таб
      const tabs: Array<'pages' | 'notifications' | 'promocodes'> = ['pages', 'notifications', 'promocodes'];
      const currentIndex = tabs.indexOf(activeTab);
      if (currentIndex > 0) {
        setActiveTab(tabs[currentIndex - 1]);
      }
    }
  };

  const [pageForm, setPageForm] = useState({
    title: '',
    slug: '',
    category_id: '',
    meta_title: '',
    meta_description: '',
    keywords: '',
    canonical_url: '',
    h1: '',
    content: '',
    status: 'draft' as 'draft' | 'published',
    featured_image: '', // Главная картинка
    show_related_articles: false, // Чекбокс №1
    show_table_of_contents: false, // Чекбокс №2
    tags: '' as string // Метки через запятую
  });

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    parent_id: '' // Родительская рубрика
  });

  // Fetch pages and categories from Supabase on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [pagesData, categoriesData] = await Promise.all([
          seoAPI.getPages(),
          seoAPI.getCategories()
        ]);
        
        setPages(pagesData);
        setCategories(categoriesData);
        
        // Если таблицы пустые, показываем информационное сообщение
        if (pagesData.length === 0 && categoriesData.length === 0) {
          console.info('SEO tables are empty. You can start creating pages.');
        }
      } catch (error) {
        console.error('Error loading data:', error);
        const errorMessage = error instanceof Error ? error.message : 'Не удалось загрузить данные из Supabase';
        
        // Проверяем, не связана ли ошибка с отсутствием таблиц
        if (errorMessage.includes('does not exist') || errorMessage.includes('relation')) {
          toast({
            title: "Таблицы не найдены",
            description: "Таблицы seo_pages или seo_categories не существуют. Выполните SQL скрипт create_seo_tables_complete.sql в Supabase SQL Editor.",
            variant: "destructive",
            duration: 10000
          });
        } else {
          toast({
            title: "Ошибка загрузки",
            description: errorMessage,
            variant: "destructive"
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Автоматически открываем форму редактирования если есть параметр edit в URL
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (editId && pages.length > 0 && !editingPage) {
      const pageToEdit = pages.find(p => p.id === editId);
      if (pageToEdit) {
        handleOpenForm(pageToEdit);
        setShowForm(true);
        // Переключаемся на вкладку страниц если не на ней
        setActiveTab('pages');
      }
    }
  }, [searchParams, pages]);

  // Auto-generate slug from title
  const transliterate = (text: string): string => {
    const ru: { [key: string]: string } = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
      'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
      'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
      'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
      ' ': '-'
    };
    return text.toLowerCase().split('').map(char => ru[char] || char).join('').replace(/[^a-z0-9-]/g, '');
  };

  // WordPress-like tag insertion function
  const insertTag = (tag: string) => {
    const textarea = document.getElementById('content-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = pageForm.content.substring(start, end);
    const content = selectedText || 'текст';

    let insertion = '';
    switch (tag) {
      case 'h2':
        // Генерируем ID из текста для якорей
        const h2Id = content
          .toLowerCase()
          .replace(/[^\wа-яё\s-]/gi, '')
          .replace(/\s+/g, '-')
          .substring(0, 50);
        insertion = `<h2 id="${h2Id}">${content}</h2>`;
        break;
      case 'h3':
        // Генерируем ID из текста для якорей
        const h3Id = content
          .toLowerCase()
          .replace(/[^\wа-яё\s-]/gi, '')
          .replace(/\s+/g, '-')
          .substring(0, 50);
        insertion = `<h3 id="${h3Id}">${content}</h3>`;
        break;
      case 'p':
        insertion = `<p>${content}</p>`;
        break;
      case 'bold':
        insertion = `<strong>${content}</strong>`;
        break;
      case 'italic':
        insertion = `<em>${content}</em>`;
        break;
      case 'ul':
        insertion = `<ul>\n  <li>${content}</li>\n</ul>`;
        break;
      case 'ol':
        insertion = `<ol>\n  <li>${content}</li>\n</ol>`;
        break;
      case 'link':
        insertion = `<a href="#">${content}</a>`;
        break;
      case 'img':
        insertion = `<img src="/путь/к/изображению.jpg" alt="${content}" />`;
        break;
      case 'div':
        insertion = `<div>\n  ${content}\n</div>`;
        break;
      case 'separator':
        insertion = `<hr class="my-8 border-t-2 border-gray-300" />`;
        break;
      default:
        insertion = content;
    }

    const newContent = pageForm.content.substring(0, start) + insertion + pageForm.content.substring(end);
    setPageForm({ ...pageForm, content: newContent });

    // Restore focus and position cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertion.length, start + insertion.length);
    }, 0);
  };

  const handleOpenForm = (page?: SEOPage) => {
    if (page) {
      setEditingPage(page);
      // Преобразуем массив тегов в строку
      const tagsString = page.tags && Array.isArray(page.tags) 
        ? page.tags.join(', ') 
        : '';
      
      setPageForm({
        title: page.title,
        slug: page.slug,
        category_id: page.category_id || '',
        meta_title: page.meta_title || '',
        meta_description: page.meta_description || '',
        keywords: page.keywords || '',
        canonical_url: page.canonical_url || '',
        h1: page.h1 || '',
        content: typeof page.content === 'string' ? page.content : JSON.stringify(page.content, null, 2),
        status: page.status || 'draft',
        featured_image: page.featured_image || '',
        show_related_articles: page.show_related_articles || false,
        show_table_of_contents: page.show_table_of_contents || false,
        tags: tagsString
      });
    } else {
      setEditingPage(null);
      setPageForm({
        title: '',
        slug: '',
        category_id: '',
        meta_title: '',
        meta_description: '',
        keywords: '',
        canonical_url: '',
        h1: '',
        content: '',
        status: 'draft',
        featured_image: '',
        show_related_articles: false,
        show_table_of_contents: false,
        tags: ''
      });
    }
    setShowForm(true);
    setShowPreview(false);
  };

  const handleSavePage = async () => {
    if (!pageForm.title || !pageForm.slug) {
      toast({
        title: "Ошибка",
        description: "Заполните название и URL страницы",
        variant: "destructive"
      });
      return;
    }

    // Validate slug format
    if (!/^[a-z0-9-]+$/.test(pageForm.slug)) {
      toast({
        title: "Ошибка",
        description: "URL может содержать только буквы a-z, цифры и дефисы",
        variant: "destructive"
      });
      return;
    }

    try {
      setSaving(true);
      
      // Check for duplicate slug using Supabase
      const slugExists = await seoAPI.checkSlugExists(pageForm.slug, editingPage?.id);
      if (slugExists) {
        toast({
          title: "Ошибка",
          description: `Страница с URL "${pageForm.slug}" уже существует`,
          variant: "destructive"
        });
        setSaving(false);
        return;
      }

      // Validate canonical URL if provided
      if (pageForm.canonical_url && !/^https?:\/\/.+/.test(pageForm.canonical_url)) {
        toast({
          title: "Ошибка",
          description: "Canonical URL должен начинаться с http:// или https://",
          variant: "destructive"
        });
        setSaving(false);
        return;
      }

      // Преобразуем строку тегов в массив
      const tagsArray = pageForm.tags 
        ? pageForm.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
        : [];

      const payload: Omit<SEOPage, 'id' | 'created_at' | 'updated_at' | 'category'> = {
        title: pageForm.title,
        slug: pageForm.slug,
        category_id: pageForm.category_id || undefined,
        meta_title: pageForm.meta_title || pageForm.title,
        meta_description: pageForm.meta_description || '',
        keywords: pageForm.keywords || '',
        canonical_url: pageForm.canonical_url || `https://electro39.ru/${pageForm.slug}`,
        h1: pageForm.h1 || pageForm.title,
        content: DOMPurify.sanitize(pageForm.content),
        status: pageForm.status,
        published_at: pageForm.status === 'published' ? new Date().toISOString() : undefined,
        featured_image: pageForm.featured_image || undefined,
        show_related_articles: pageForm.show_related_articles || false,
        show_table_of_contents: pageForm.show_table_of_contents || false,
        tags: tagsArray.length > 0 ? tagsArray : undefined
      };

      let savedPage: SEOPage;
      if (editingPage) {
        savedPage = await seoAPI.updatePage(editingPage.id, payload);
        setPages(pages.map(p => p.id === editingPage.id ? savedPage : p));
        toast({
          title: "Успешно",
          description: "SEO страница обновлена"
        });
      } else {
        savedPage = await seoAPI.createPage(payload);
        setPages([savedPage, ...pages]);
        toast({
          title: "Успешно",
          description: "SEO страница создана"
        });
      }

      setShowForm(false);
      setPageForm({
        title: '',
        slug: '',
        category_id: '',
        meta_title: '',
        meta_description: '',
        keywords: '',
        canonical_url: '',
        h1: '',
        content: '',
        status: 'draft',
        featured_image: '',
        show_related_articles: false,
        show_table_of_contents: false,
        tags: ''
      });
    } catch (error: any) {
      console.error('Error saving page:', error);
      const errorMessage = error?.message || error?.error?.message || "Не удалось сохранить страницу в Supabase";
      toast({
        title: "Ошибка сохранения",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePage = async (id: string) => {
    if (!window.confirm('Удалить эту страницу?')) return;

    try {
      await seoAPI.deletePage(id);
      setPages(pages.filter(p => p.id !== id));
      toast({
        title: "Успешно",
        description: "SEO страница удалена"
      });
    } catch (error) {
      console.error('Error deleting page:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось удалить страницу",
        variant: "destructive"
      });
    }
  };

  const handleTogglePublish = async (id: string) => {
    const page = pages.find(p => p.id === id);
    if (!page) return;

    const newStatus = page.status === 'published' ? 'draft' : 'published';

    try {
      const updatedPage = await seoAPI.updatePage(id, {
        status: newStatus,
        published_at: newStatus === 'published' ? new Date().toISOString() : undefined
      });
      
      setPages(pages.map(p => p.id === id ? updatedPage : p));
      toast({
        title: "Успешно",
        description: newStatus === 'published' ? 'Страница опубликована' : 'Страница снята с публикации'
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статус страницы",
        variant: "destructive"
      });
    }
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name) {
      toast({
        title: "Ошибка",
        description: "Введите название категории",
        variant: "destructive"
      });
      return;
    }

    try {
      const payload = {
        name: categoryForm.name,
        slug: categoryForm.slug || transliterate(categoryForm.name),
        description: categoryForm.description,
        parent_id: categoryForm.parent_id || undefined
      };

      const newCategory = await seoAPI.createCategory(payload);
      setCategories([...categories, newCategory]);
      toast({
        title: "Успешно",
        description: "Категория создана"
      });
      setShowCategoryForm(false);
      setCategoryForm({ name: '', slug: '', description: '', parent_id: '' });
    } catch (error) {
      console.error('Error creating category:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось создать категорию",
        variant: "destructive"
      });
    }
  };

  const filteredPages = pages.filter(page => {
    const matchesSearch = page.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      page.slug.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || page.category_id === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <AdminHeader />
      <AdminNavigation />

      <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-4">
        {/* Вкладки для переключения между SEO, уведомлениями и промокодами */}
        <div 
          className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <button
            onClick={() => setActiveTab('pages')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'pages'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon name="FileText" size={16} className="inline mr-2" />
            SEO Страницы
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'notifications'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon name="Bell" size={16} className="inline mr-2" />
            Push-уведомления
          </button>
          <button
            onClick={() => setActiveTab('promocodes')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'promocodes'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon name="Tag" size={16} className="inline mr-2" />
            Промокоды
          </button>
        </div>

        <div className="space-y-6">
          {activeTab === 'notifications' ? (
            <NotificationSettings />
          ) : activeTab === 'promocodes' ? (
            <PromoCodeManager />
          ) : (
            <>
          {showForm && (
            <Card className="p-6">
              <div className="mb-4">
                <h2 className="text-xl font-bold">
                  {editingPage ? 'Редактировать SEO страницу' : 'Создать SEO страницу'}
                </h2>
              </div>
              
              <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Название страницы *</Label>
                      <Input
                        value={pageForm.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          setPageForm({ 
                            ...pageForm, 
                            title,
                            slug: !editingPage ? transliterate(title) : pageForm.slug
                          });
                        }}
                        placeholder=""
                      />
                    </div>
                    <div>
                      <Label>URL (slug) *</Label>
                      <Input
                        value={pageForm.slug}
                        onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
                        placeholder=""
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Категория</Label>
                      <div className="flex gap-2">
                        <select
                          value={pageForm.category_id}
                          onChange={(e) => setPageForm({ ...pageForm, category_id: e.target.value })}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                        >
                          <option value="">Без категории</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setShowCategoryForm(!showCategoryForm)}
                          title="Создать категорию"
                        >
                          <Icon name="Plus" size={16} />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label>Canonical URL</Label>
                      <Input
                        value={pageForm.canonical_url}
                        onChange={(e) => setPageForm({ ...pageForm, canonical_url: e.target.value })}
                        placeholder={`https://electro39.ru/${pageForm.slug || 'url'}`}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Оставьте пустым для автоматического
                      </p>
                    </div>
                  </div>

                  {showCategoryForm && (
                    <Card className="p-4 bg-blue-50 border-2 border-blue-300">
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm">Создать новую рубрику</h3>
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            placeholder="Название рубрики"
                            value={categoryForm.name}
                            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value, slug: transliterate(e.target.value) })}
                          />
                          <Input
                            placeholder="Ярлык (URL)"
                            value={categoryForm.slug}
                            onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label className="text-sm">Родительская рубрика</Label>
                          <select
                            value={categoryForm.parent_id}
                            onChange={(e) => setCategoryForm({ ...categoryForm, parent_id: e.target.value })}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background mt-1"
                          >
                            <option value="">Нет (основная рубрика)</option>
                            {categories.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                          </select>
                        </div>
                        <Input
                          placeholder="Описание (необязательно)"
                          value={categoryForm.description}
                          onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSaveCategory}>
                            <Icon name="Save" size={14} className="mr-1" />
                            Создать
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setShowCategoryForm(false)}>
                            Отмена
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )}

                  <div>
                    <Label>Meta Title (заголовок для поисковиков)</Label>
                    <Input
                      value={pageForm.meta_title}
                      onChange={(e) => setPageForm({ ...pageForm, meta_title: e.target.value })}
                      placeholder=""
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Рекомендуемая длина: 50-60 символов
                    </p>
                  </div>

                  <div>
                    <Label>Meta Description (описание для поисковиков)</Label>
                    <Textarea
                      value={pageForm.meta_description}
                      onChange={(e) => setPageForm({ ...pageForm, meta_description: e.target.value })}
                      placeholder=""
                      rows={3}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Рекомендуемая длина: 150-160 символов
                    </p>
                  </div>

                  <div>
                    <Label>Ключевые слова (через запятую)</Label>
                    <Input
                      value={pageForm.keywords}
                      onChange={(e) => setPageForm({ ...pageForm, keywords: e.target.value })}
                      placeholder=""
                    />
                  </div>

                  <div>
                    <Label>H1 заголовок на странице</Label>
                    <Input
                      value={pageForm.h1}
                      onChange={(e) => setPageForm({ ...pageForm, h1: e.target.value })}
                      placeholder=""
                    />
                  </div>

                  <div>
                    <Label>Главная картинка (URL)</Label>
                    <Input
                      value={pageForm.featured_image}
                      onChange={(e) => setPageForm({ ...pageForm, featured_image: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Изображение будет отображаться под заголовком на странице
                    </p>
                  </div>

                  <div>
                    <Label>Метки (через запятую)</Label>
                    <Input
                      value={pageForm.tags}
                      onChange={(e) => setPageForm({ ...pageForm, tags: e.target.value })}
                      placeholder="электромонтаж, проводка, розетки"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Используется для перелинковки и группировки статей
                    </p>
                  </div>

                  <div className="space-y-3 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                    <Label className="text-base font-semibold">Дополнительные опции</Label>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="show_related_articles"
                        checked={pageForm.show_related_articles}
                        onCheckedChange={(checked) => 
                          setPageForm({ ...pageForm, show_related_articles: !!checked })
                        }
                      />
                      <Label htmlFor="show_related_articles" className="cursor-pointer">
                        Показывать контейнеры "Читайте наши другие статьи" и "Другие советы в этой же категории"
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="show_table_of_contents"
                        checked={pageForm.show_table_of_contents}
                        onCheckedChange={(checked) => 
                          setPageForm({ ...pageForm, show_table_of_contents: !!checked })
                        }
                      />
                      <Label htmlFor="show_table_of_contents" className="cursor-pointer">
                        Автоматически генерировать "Содержание" на основе заголовков (H1-H4)
                      </Label>
                    </div>
                  </div>

                  <div>
                    <Label>Контент страницы (HTML или обычный текст)</Label>
                    
                    {/* WordPress-like toolbar */}
                    <div className="mt-2 mb-2 p-2 bg-gray-100 border border-gray-300 rounded-lg flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => insertTag('h2')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-semibold"
                        title="Вставить H2"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('h3')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-semibold"
                        title="Вставить H3"
                      >
                        H3
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('p')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Вставить параграф"
                      >
                        <Icon name="Type" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('bold')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 font-bold"
                        title="Жирный текст"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('italic')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 italic"
                        title="Курсив"
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('ul')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Маркированный список"
                      >
                        <Icon name="List" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('ol')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Нумерованный список"
                      >
                        <Icon name="ListOrdered" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('link')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Вставить ссылку"
                      >
                        <Icon name="Link" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('img')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Вставить изображение"
                      >
                        <Icon name="Image" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('div')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Вставить контейнер"
                      >
                        <Icon name="Square" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertTag('separator')}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        title="Вставить разделитель"
                      >
                        <Icon name="Minus" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPreview(!showPreview)}
                        className={`px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50 ml-auto ${
                          showPreview ? 'bg-blue-100 text-blue-700' : 'bg-white'
                        }`}
                        title="Предпросмотр"
                      >
                        <Icon name="Eye" size={16} className="inline mr-1" />
                        {showPreview ? 'Редактор' : 'Превью'}
                      </button>
                    </div>

                    {showPreview ? (
                      <div 
                        className="p-4 border border-gray-300 rounded-lg bg-white min-h-[200px]"
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(pageForm.content) }}
                      />
                    ) : (
                      <Textarea
                        id="content-textarea"
                        value={pageForm.content}
                        onChange={(e) => setPageForm({ ...pageForm, content: e.target.value })}
                        placeholder=""
                        rows={12}
                        className="font-mono text-sm"
                      />
                    )}
                  </div>

                <div className="flex gap-3 pt-4">
                  <Button onClick={handleSavePage} className="flex-1">
                    <Icon name="Save" size={16} className="mr-2" />
                    Сохранить
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowForm(false)}
                    className="flex-1"
                  >
                    Отмена
                  </Button>
                </div>
              </div>
            </Card>
          )}

         {/* Скрываем контейнер с категориями и поиском в режиме редактирования */}
          {!showForm && (
            <Card className="p-6">
              <div className="mb-4 space-y-3">
                {saving && (
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3 flex items-center gap-3">
                    <Icon name="RefreshCw" size={20} className="animate-spin text-blue-600" />
                    <div>
                      <p className="font-semibold text-blue-900">Сохранение в Supabase...</p>
                      <p className="text-sm text-blue-700">Пожалуйста, подождите</p>
                    </div>
                  </div>
                )}
                
                {loading ? (
                  // Show skeleton loader while data is loading
                  <SkeletonLoader />
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <Input
                        placeholder="Поиск по названию или URL..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1"
                      />
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background sm:w-48"
                      >
                        <option value="all">Все категории</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                      <Button 
                        onClick={() => handleOpenForm()}
                        className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white whitespace-nowrap"
                      >
                        <Icon name="Plus" size={16} className="mr-2" />
                        Добавить SEO страницу
                      </Button>
                    </div>
                    {/* Скрываем статистику в режиме редактирования */}
                    {categories.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Icon name="FolderOpen" size={14} />
                        <span>Категорий: {categories.length}</span>
                        <span className="mx-2">•</span>
                        <Icon name="FileText" size={14} />
                        <span>Страниц: {pages.length} ({pages.filter(p => p.status === 'published').length} опубл.)</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {!loading && filteredPages.length === 0 ? (
              <div className="text-center py-12">
                <Icon name="FileText" size={64} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">
                  {pages.length === 0 ? 'Нет SEO страниц' : 'Страницы не найдены'}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {pages.length === 0 
                    ? 'Создайте первую SEO страницу для продвижения в поисковиках' 
                    : 'Попробуйте изменить поисковый запрос'}
                </p>
                {pages.length === 0 && (
                  <Button onClick={() => handleOpenForm()}>
                    <Icon name="Plus" size={16} className="mr-2" />
                    Создать первую страницу
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPages.map((page) => (
                  <Card key={page.id} className="p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{page.title}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            page.status === 'published' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {page.status === 'published' ? 'Опубликовано' : 'Черновик'}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          <Icon name="Link" size={14} className="inline mr-1" />
                          /{page.slug}
                        </p>
                        {page.meta_description && (
                          <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                            {page.meta_description}
                          </p>
                        )}
                        {page.keywords && (
                          <div className="flex flex-wrap gap-1">
                            {page.keywords.split(',').slice(0, 5).map((keyword, idx) => (
                              <span 
                                key={idx}
                                className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs"
                              >
                                {keyword.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 ml-4">
                        {page.status === 'published' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              // Правильная URL структура: /category-slug/page-slug или /page-slug
                              const url = page.category 
                                ? `/${typeof page.category === 'object' ? page.category.slug : page.category}/${page.slug}`
                                : `/${page.slug}`;
                              window.open(url, '_blank');
                            }}
                            title="Просмотреть страницу"
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Icon name="ExternalLink" size={16} />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleTogglePublish(page.id)}
                          title={page.status === 'published' ? 'Снять с публикации' : 'Опубликовать'}
                        >
                          <Icon name={page.status === 'published' ? 'EyeOff' : 'Eye'} size={16} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenForm(page)}
                          title="Редактировать"
                        >
                          <Icon name="Edit" size={16} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeletePage(page.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Удалить"
                        >
                          <Icon name="Trash2" size={16} />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              )}
            </Card>
          )}

          {/* Скрываем советы по SEO в режиме редактирования */}
          {!showForm && (
            <Card className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200">
              <div className="flex items-start gap-4">
                <Icon name="Lightbulb" size={32} className="text-blue-600 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-lg mb-2">Советы по SEO оптимизации</h3>
                  <ul className="space-y-1 text-sm text-gray-700">
                    <li>✓ Используйте ключевые слова в заголовках H1, Meta Title и URL</li>
                    <li>✓ Meta Description должно быть уникальным для каждой страницы</li>
                    <li>✓ Создавайте уникальный контент с полезной информацией</li>
                    <li>✓ Оптимальная длина текста на странице - 500-1000 слов</li>
                    <li>✓ Используйте внутренние ссылки на другие страницы вашего сайта</li>
                  </ul>
                </div>
              </div>
            </Card>
          )}
            </>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
};

export default SEOBuilder;
