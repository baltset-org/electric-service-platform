import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import PageNavigation from '@/components/PageNavigation';
import ContactModal from '@/components/ContactModal';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import { getSeoPageBySlug, PayloadSeoPage } from '@/lib/payloadApi';

/**
 * Компонент для отображения SEO-страниц из Payload CMS
 * Оптимизирован для продвижения в топ Яндекса
 */
export default function SeoPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState<PayloadSeoPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [showContactModal, setShowContactModal] = useState(false);

  useEffect(() => {
    if (!slug) return;

    async function loadPage() {
      setLoading(true);
      const data = await getSeoPageBySlug(slug!);
      setPage(data);
      setLoading(false);

      if (!data) {
        // Если страница не найдена, перенаправляем на 404
        setTimeout(() => navigate('/404'), 100);
      }
    }

    loadPage();
  }, [slug, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Icon name="Loader2" size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!page) {
    return null;
  }

  return (
    <>
      {/* SEO Meta Tags через document.title и meta */}
      {page && (
        <>
          {/* Устанавливаем title через useEffect */}
          {(() => {
            useEffect(() => {
              document.title = page.metaTitle || page.title;
              
              // Обновляем meta description
              let metaDesc = document.querySelector('meta[name="description"]');
              if (!metaDesc) {
                metaDesc = document.createElement('meta');
                metaDesc.setAttribute('name', 'description');
                document.head.appendChild(metaDesc);
              }
              metaDesc.setAttribute('content', page.metaDescription || '');
              
              // Cleanup
              return () => {
                document.title = 'БАЛТСЕТЬ | Услуги электрика';
              };
            }, []);
            return null;
          })()}
        </>
      )}

      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-24">
        <PageHeader />
        
        <div className="max-w-md md:max-w-4xl lg:max-w-6xl mx-auto">
          <PageNavigation onContactClick={() => setShowContactModal(true)} />
          
          <div className="p-6 space-y-6">
            {/* Хлебные крошки для SEO */}
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <button onClick={() => navigate('/')} className="hover:text-blue-600">
                Главная
              </button>
              <Icon name="ChevronRight" size={14} />
              <span className="text-gray-900">{page.title}</span>
            </div>

            {/* Основной контент */}
            <Card className="p-6 md:p-8 bg-white shadow-lg">
              {/* Заголовок H1 для SEO */}
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                {page.title}
              </h1>

              {/* Дата публикации для SEO */}
              {page.publishedAt && (
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200">
                  <Icon name="Calendar" size={16} />
                  <time dateTime={page.publishedAt}>
                    {new Date(page.publishedAt).toLocaleDateString('ru-RU', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </time>
                </div>
              )}

              {/* Rich Text Content от Payload */}
              <div 
                className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-600 prose-strong:text-gray-900"
                dangerouslySetInnerHTML={{ __html: renderContent(page.content) }}
              />

              {/* CTA кнопка */}
              <div className="mt-8 pt-8 border-t border-gray-200">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    Готовы начать?
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Закажите услугу прямо сейчас или получите бесплатную консультацию
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      size="lg"
                      onClick={() => navigate('/products')}
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    >
                      <Icon name="ShoppingCart" size={20} className="mr-2" />
                      Выбрать услугу
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => setShowContactModal(true)}
                    >
                      <Icon name="Phone" size={20} className="mr-2" />
                      Связаться
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Дополнительные ссылки для внутренней перелинковки */}
            <Card className="p-6 bg-white shadow-lg">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Другие полезные страницы
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => navigate('/products')}
                  className="flex items-center gap-2 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <Icon name="List" size={20} className="text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Все услуги</span>
                </button>
                <button
                  onClick={() => navigate('/contact')}
                  className="flex items-center gap-2 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <Icon name="MessageCircle" size={20} className="text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Контакты</span>
                </button>
              </div>
            </Card>
          </div>
        </div>

        <ContactModal open={showContactModal} onClose={() => setShowContactModal(false)} />
      </div>
    </>
  );
}

/**
 * Рендер контента из Payload CMS
 * Преобразует rich text в HTML
 */
function renderContent(content: any): string {
  if (!content) return '';
  
  // Если контент уже HTML строка
  if (typeof content === 'string') {
    return content;
  }
  
  // Если это Payload Lexical/Slate JSON
  if (Array.isArray(content)) {
    return content.map(node => renderNode(node)).join('');
  }
  
  return '';
}

/**
 * Рендер одного узла контента
 */
function renderNode(node: any): string {
  if (!node) return '';
  
  const { type, children, text } = node;
  
  // Текстовый узел
  if (text !== undefined) {
    let html = text;
    if (node.bold) html = `<strong>${html}</strong>`;
    if (node.italic) html = `<em>${html}</em>`;
    if (node.underline) html = `<u>${html}</u>`;
    return html;
  }
  
  // Блочные элементы
  const childContent = children ? children.map((child: any) => renderNode(child)).join('') : '';
  
  switch (type) {
    case 'h1': return `<h1>${childContent}</h1>`;
    case 'h2': return `<h2>${childContent}</h2>`;
    case 'h3': return `<h3>${childContent}</h3>`;
    case 'h4': return `<h4>${childContent}</h4>`;
    case 'h5': return `<h5>${childContent}</h5>`;
    case 'h6': return `<h6>${childContent}</h6>`;
    case 'p': return `<p>${childContent}</p>`;
    case 'ul': return `<ul>${childContent}</ul>`;
    case 'ol': return `<ol>${childContent}</ol>`;
    case 'li': return `<li>${childContent}</li>`;
    case 'link': return `<a href="${node.url}" target="${node.newTab ? '_blank' : '_self'}">${childContent}</a>`;
    case 'quote': return `<blockquote>${childContent}</blockquote>`;
    default: return childContent;
  }
}
