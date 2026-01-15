import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { getSeoPageBySlug, getSeoPageByCategoryAndSlug, type UnifiedSeoPage } from '@/lib/seoApi';
import TableOfContents from '@/components/TableOfContents';
import Icon from '@/components/ui/icon';
import DOMPurify from 'dompurify';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import BottomNavigation from '@/components/BottomNavigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { processSeoContent } from '@/utils/seoContentProcessor';

/**
 * Страница отображения SEO-контента
 * Автоматически генерирует содержание и отображает контент
 */
const SeoPageView = () => {
  const { category, slug: slugParam } = useParams<{ category?: string; slug: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [page, setPage] = useState<UnifiedSeoPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Определяем slug: если есть category и slug, используем оба; если только slug, используем его
  const actualSlug = category && slugParam ? slugParam : (slugParam || category);
  
  // Хлебные крошки - правильная структура без /seo
  const breadcrumbs = [
    { label: 'Главная', path: '/' },
    ...(page?.category ? [{ label: typeof page.category === 'string' ? page.category : (page.category as any)?.name || '', path: `/${typeof page.category === 'string' ? page.category : (page.category as any)?.slug || ''}` }] : []),
    { label: page?.title || 'Страница', path: '' }
  ];

  useEffect(() => {
    if (!actualSlug) {
      setError('Slug не указан');
      setLoading(false);
      return;
    }

    const fetchPage = async () => {
      try {
        setLoading(true);
        // Если есть category и slug, используем специальный метод
        let data;
        if (category && slugParam) {
          data = await getSeoPageByCategoryAndSlug(category, slugParam);
        } else {
          data = await getSeoPageBySlug(actualSlug);
        }
        
        if (!data) {
          setError('Страница не найдена');
          setPage(null);
        } else {
          setPage(data);
          setError(null);
          
          // Set meta tags
          document.title = data.metaTitle || data.title;
          
          // Meta description
          let metaDesc = document.querySelector('meta[name="description"]');
          if (!metaDesc) {
            metaDesc = document.createElement('meta');
            metaDesc.setAttribute('name', 'description');
            document.head.appendChild(metaDesc);
          }
          metaDesc.setAttribute('content', data.metaDescription || '');
          
          // Meta keywords
          if (data.keywords) {
            let metaKeywords = document.querySelector('meta[name="keywords"]');
            if (!metaKeywords) {
              metaKeywords = document.createElement('meta');
              metaKeywords.setAttribute('name', 'keywords');
              document.head.appendChild(metaKeywords);
            }
            metaKeywords.setAttribute('content', data.keywords);
          }
          
          // Canonical URL - правильная структура без /seo и /category/
          const canonicalUrl = data.canonicalUrl || 
            (data.category ? 
              `${window.location.origin}/${typeof data.category === 'object' ? (data.category.slug || data.category.name) : data.category}/${data.slug}` :
              `${window.location.origin}/${data.slug}`);
            
          let canonical = document.querySelector('link[rel="canonical"]');
          if (!canonical) {
            canonical = document.createElement('link');
            canonical.setAttribute('rel', 'canonical');
            document.head.appendChild(canonical);
          }
          canonical.setAttribute('href', canonicalUrl);
        }
      } catch (err) {
        console.error('Error loading SEO page:', err);
        setError('Ошибка загрузки страницы');
      } finally {
        setLoading(false);
      }
    };

    fetchPage();
  }, [category, slugParam, actualSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Загрузка страницы..." />
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Icon name="AlertCircle" size={64} className="text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Страница не найдена</h1>
          <p className="text-gray-600 mb-6">{error || 'Запрошенная страница не существует'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            На главную
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
      <PageHeader />
      <PageNavigation />
      
      <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto px-6">
        {/* Основной контейнер с контентом */}
        <div className="bg-white rounded-3xl border-0 shadow-sm p-8 mb-8">
          {/* Хлебные крошки внутри контейнера */}
          <nav className="mb-6 flex items-center gap-2 text-sm text-gray-600">
            {breadcrumbs.map((crumb, index) => (
              <div key={index} className="flex items-center gap-2">
                {index > 0 && <Icon name="ChevronRight" size={14} className="text-gray-400" />}
                {crumb.path ? (
                  <button
                    onClick={() => navigate(crumb.path)}
                    className="hover:text-gray-900 transition-colors"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="text-gray-900 font-medium">{crumb.label}</span>
                )}
              </div>
            ))}
          </nav>

          {/* Кнопка редактирования для админа */}
          {user?.role === 'admin' && (
            <div className="mb-4 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Переключаем режим редактирования или открываем в новой вкладке
                  if (searchParams.get('edit') === page.id) {
                    // Если уже в режиме редактирования, открываем в новой вкладке
                    window.open(`/seo-builder?edit=${page.id}`, '_blank');
                  } else {
                    // Переходим на страницу редактирования с параметром edit
                    navigate(`/seo-builder?edit=${page.id}`);
                  }
                }}
                className="gap-2"
              >
                <Icon name="Edit" size={16} />
                Редактировать страницу
              </Button>
            </div>
          )}

          {/* Заголовок H1 */}
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 leading-tight">
            {page.h1 || page.title}
          </h1>
          {page.metaDescription && (
            <p className="text-lg text-gray-600 leading-relaxed mb-6">
              {page.metaDescription}
            </p>
          )}

          {/* Автоматическое содержание (Быстрые ссылки) - внутри контейнера */}
          <div className="mb-6">
            <TableOfContents content={page.content} />
          </div>

          {/* Контент страницы - внутри контейнера */}
          <article>
            <div 
              className="prose prose-lg max-w-none
                prose-headings:font-bold prose-headings:text-gray-900 prose-headings:tracking-tight
                prose-h2:text-3xl prose-h2:mt-12 prose-h2:mb-6 prose-h2:border-b prose-h2:border-gray-200 prose-h2:pb-3
                prose-h3:text-2xl prose-h3:mt-8 prose-h3:mb-4
                prose-p:text-gray-700 prose-p:leading-relaxed prose-p:mb-4
                prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline
                prose-strong:text-gray-900 prose-strong:font-semibold
                prose-ul:my-6 prose-ul:space-y-2
                prose-ol:my-6 prose-ol:space-y-2
                prose-li:text-gray-700 prose-li:leading-relaxed
                prose-img:rounded-2xl prose-img:shadow-md prose-img:my-8
                prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50 prose-blockquote:py-4 prose-blockquote:px-6 prose-blockquote:my-6 prose-blockquote:rounded-r-lg
                prose-code:bg-gray-100 prose-code:px-2 prose-code:py-1 prose-code:rounded prose-code:text-sm prose-code:font-mono prose-code:text-gray-800
                prose-pre:bg-gray-900 prose-pre:text-gray-100 prose-pre:rounded-xl prose-pre:p-4 prose-pre:my-6"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(
                processSeoContent(page.content, page.title || page.h1 || '')
              ) }}
            />
          </article>
        </div>
      </div>
      
      <BottomNavigation />
    </div>
  );
};

export default SeoPageView;
