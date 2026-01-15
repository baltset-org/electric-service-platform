// Компонент динамической страницы из Payload CMS - с единым дизайном сайта
import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { ArrowLeft, Phone, Clock, Image as ImageIcon } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import PageNavigation from '@/components/PageNavigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || '/payload-api';

interface Media {
  url: string
  alt?: string
  filename: string
  width?: number
  height?: number
}

interface Page {
  id: string
  title: string
  slug: string
  heroImage?: Media
  excerpt?: string
  content: any
  gallery?: Array<{
    image: Media
    caption?: string
  }>
  ctaButton?: {
    text: string
    link: string
  }
  status: 'draft' | 'published'
}

export default function CMSPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [page, setPage] = useState<Page | null>(null)
  const [loading, setLoading] = useState(true)
  const [showContactModal, setShowContactModal] = useState(false)

  // Загрузка страницы из Payload CMS
  useEffect(() => {
    const fetchPage = async () => {
      try {
        setLoading(true)
        const response = await fetch(
          `${PAYLOAD_API_URL}/api/pages?where[slug][equals]=${slug}&where[status][equals]=published`
        )
        const data = await response.json()
        
        if (data.docs && data.docs.length > 0) {
          setPage(data.docs[0])
        } else {
          setPage(null)
        }
      } catch (error) {
        console.error('Error loading page:', error)
        setPage(null)
      } finally {
        setLoading(false)
      }
    }

    if (slug) {
      fetchPage()
    }
  }, [slug])

  // Обновляем мета-теги
  useEffect(() => {
    if (page) {
      document.title = `${page.title} - Balt-Set.ru`
      
      let descMeta = document.querySelector('meta[name="description"]')
      if (!descMeta) {
        descMeta = document.createElement('meta')
        descMeta.setAttribute('name', 'description')
        document.head.appendChild(descMeta)
      }
      descMeta.setAttribute('content', page.excerpt || page.title)
    }
  }, [page])

  // Показываем загрузку - в стиле сайта
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-6"></div>
          <p className="text-lg text-gray-600 font-semibold">Загрузка страницы...</p>
        </div>
      </div>
    )
  }

  // Показываем 404
  if (!page) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="max-w-md w-full p-12 text-center bg-white shadow-2xl">
          <div className="text-9xl mb-6">🔍</div>
          <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
          <p className="text-xl text-gray-600 mb-8">Страница не найдена</p>
          <Button
            onClick={() => navigate('/electrical')}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            На главную
          </Button>
        </Card>
      </div>
    )
  }

  // Рендер Rich Text контента
  const renderRichText = (content: any) => {
    if (!content) return null
    
    // Slate Editor формат
    if (Array.isArray(content)) {
      return content.map((node: any, index: number) => {
        if (node.type === 'h1') {
          return <h1 key={index} className="text-4xl font-bold mb-6 text-gray-900">{node.children[0]?.text}</h1>
        }
        if (node.type === 'h2') {
          return <h2 key={index} className="text-3xl font-bold mb-4 text-gray-800">{node.children[0]?.text}</h2>
        }
        if (node.type === 'h3') {
          return <h3 key={index} className="text-2xl font-semibold mb-3 text-gray-800">{node.children[0]?.text}</h3>
        }
        if (node.type === 'ul') {
          return (
            <ul key={index} className="list-disc list-inside space-y-2 mb-4 text-gray-700">
              {node.children?.map((li: any, i: number) => (
                <li key={i}>{li.children[0]?.text}</li>
              ))}
            </ul>
          )
        }
        if (node.type === 'ol') {
          return (
            <ol key={index} className="list-decimal list-inside space-y-2 mb-4 text-gray-700">
              {node.children?.map((li: any, i: number) => (
                <li key={i}>{li.children[0]?.text}</li>
              ))}
            </ol>
          )
        }
        // Обычный параграф
        return (
          <p key={index} className="mb-4 text-lg text-gray-700 leading-relaxed">
            {node.children?.map((child: any, i: number) => {
              let text = child.text || ''
              if (child.bold) return <strong key={i}>{text}</strong>
              if (child.italic) return <em key={i}>{text}</em>
              if (child.underline) return <u key={i}>{text}</u>
              return <span key={i}>{text}</span>
            })}
          </p>
        )
      })
    }
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pb-20">
      <PageHeader />
      <PageNavigation 
        onContactClick={() => setShowContactModal(true)} 
        showContinueButton={false}
      />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero секция */}
        <Card className="mb-8 overflow-hidden bg-white shadow-xl">
          {page.heroImage && (
            <div className="relative h-96 overflow-hidden">
              <img
                src={`${PAYLOAD_API_URL}${page.heroImage.url}`}
                alt={page.heroImage.alt || page.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                <div className="p-8 text-white">
                  <h1 className="text-5xl font-bold mb-3">{page.title}</h1>
                  {page.excerpt && (
                    <p className="text-xl text-blue-100">{page.excerpt}</p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {!page.heroImage && (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-12 text-white">
              <h1 className="text-5xl font-bold mb-4">{page.title}</h1>
              {page.excerpt && (
                <p className="text-xl text-blue-100">{page.excerpt}</p>
              )}
            </div>
          )}
        </Card>

        {/* Основной контент */}
        <Card className="p-8 mb-8 bg-white shadow-lg">
          <div className="prose prose-lg max-w-none">
            {renderRichText(page.content)}
          </div>
        </Card>

        {/* Галерея */}
        {page.gallery && page.gallery.length > 0 && (
          <Card className="p-8 mb-8 bg-white shadow-lg">
            <h2 className="text-3xl font-bold mb-6 text-gray-900">🖼️ Галерея</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {page.gallery.map((item, index) => (
                <div key={index} className="group relative overflow-hidden rounded-xl shadow-md hover:shadow-2xl transition-all duration-300">
                  <img
                    src={`${PAYLOAD_API_URL}${item.image.url}`}
                    alt={item.caption || `Фото ${index + 1}`}
                    className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  {item.caption && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                      <p className="text-white text-sm">{item.caption}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* CTA блок */}
        {page.ctaButton && (
          <Card className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-10 text-center shadow-2xl">
            <h2 className="text-4xl font-bold mb-4">Готовы заказать?</h2>
            <p className="text-xl mb-8 text-blue-100">Свяжитесь с нами прямо сейчас</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={() => navigate(page.ctaButton?.link || '/products')}
                size="lg"
                className="bg-white text-blue-600 hover:bg-blue-50 font-bold text-lg px-8 py-6"
              >
                {page.ctaButton?.text || 'Заказать услугу'}
              </Button>
              <Button
                onClick={() => window.location.href = 'tel:+79112345678'}
                size="lg"
                variant="outline"
                className="border-2 border-white text-white hover:bg-white/20 font-semibold text-lg px-8 py-6"
              >
                <Phone className="w-5 h-5 mr-2" />
                Позвонить
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
