import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import BottomNavigation from '@/components/BottomNavigation';
import { pagesService, Page } from '@/services/pagesService';
import { getSeoPageBySlug, type UnifiedSeoPage } from '@/lib/seoApi';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import SeoPageView from './SeoPageView';

export default function DynamicPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState<Page | null>(null);
  const [seoPage, setSeoPage] = useState<UnifiedSeoPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      navigate('/');
      return;
    }

    const loadPage = async () => {
      // Сначала проверяем pagesService
      const foundPage = pagesService.getPageBySlug(slug);
      
      if (foundPage) {
        setPage(foundPage);
        setLoading(false);
        return;
      }

      // Если не найдено, проверяем SEO страницы
      const seoPageData = await getSeoPageBySlug(slug);
      
      if (seoPageData) {
        setSeoPage(seoPageData);
        setLoading(false);
        return;
      }

      // Если ничего не найдено, редирект на главную
      setTimeout(() => navigate('/'), 2000);
      setLoading(false);
    };

    loadPage();
  }, [slug, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
        <PageHeader />
        <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-8">
          <Card className="p-8 text-center">
            <Icon name="Loader2" className="animate-spin mx-auto mb-4" size={48} />
            <p className="text-gray-600">Загрузка...</p>
          </Card>
        </main>
        <BottomNavigation />
      </div>
    );
  }

  // Если это SEO страница, используем SeoPageView компонент
  if (seoPage) {
    return <SeoPageView />;
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
        <PageHeader />
        <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-8">
          <Card className="p-8 text-center">
            <Icon name="FileQuestion" className="mx-auto mb-4 text-gray-400" size={64} />
            <h1 className="text-2xl font-bold mb-2">Страница не найдена</h1>
            <p className="text-gray-600 mb-4">Запрошенная страница не существует или не опубликована</p>
            <p className="text-sm text-gray-500">Перенаправление на главную...</p>
          </Card>
        </main>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-32">
      <PageHeader />
      <main className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-3 py-8">
        <Card className="p-8">
          <h1 className="text-3xl font-bold mb-6 text-gray-900">{page.title}</h1>
          <div 
            className="prose prose-blue max-w-none"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
          <div className="mt-8 pt-6 border-t border-gray-200 text-sm text-gray-500">
            <p>Последнее обновление: {new Date(page.updatedAt).toLocaleString('ru-RU')}</p>
          </div>
        </Card>
      </main>
      <BottomNavigation />
    </div>
  );
}
