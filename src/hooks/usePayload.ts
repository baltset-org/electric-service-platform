// React хук для работы с Payload CMS API

import { useState, useEffect } from 'react'

const PAYLOAD_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3001/api'

interface FetchOptions {
  page?: number
  limit?: number
  where?: Record<string, any>
  sort?: string
}

interface PayloadResponse<T> {
  docs: T[]
  totalDocs: number
  limit: number
  page: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export function usePayloadCollection<T>(
  collection: string,
  options: FetchOptions = {}
) {
  const [data, setData] = useState<PayloadResponse<T> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Строим query параметры
        const params = new URLSearchParams()
        
        if (options.page) params.append('page', options.page.toString())
        if (options.limit) params.append('limit', options.limit.toString())
        if (options.sort) params.append('sort', options.sort)
        
        // Добавляем where условия
        if (options.where) {
          Object.entries(options.where).forEach(([key, value]) => {
            if (typeof value === 'object') {
              Object.entries(value).forEach(([operator, val]) => {
                params.append(`where[${key}][${operator}]`, String(val))
              })
            } else {
              params.append(`where[${key}]`, String(value))
            }
          })
        }
        
        const url = `${PAYLOAD_API_URL}/${collection}?${params.toString()}`
        const response = await fetch(url)
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        
        const json = await response.json()
        setData(json)
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e : new Error('Unknown error'))
        setData(null)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [collection, JSON.stringify(options)])

  return { data, loading, error }
}

// Хук для получения одного документа по slug
export function usePayloadDoc<T>(collection: string, slug: string) {
  const { data, loading, error } = usePayloadCollection<T>(collection, {
    where: { slug: { equals: slug } },
    limit: 1,
  })

  return {
    doc: data?.docs[0] || null,
    loading,
    error,
  }
}

// Пример использования:
/*

// Получить все опубликованные страницы
const { data, loading, error } = usePayloadCollection('pages', {
  where: {
    status: { equals: 'published' }
  },
  limit: 10,
  page: 1,
  sort: '-publishedAt'
})

// Получить конкретную страницу по slug
const { doc, loading, error } = usePayloadDoc('pages', 'uslugi-elektrika')

// Получить услуги категории "розетки"
const { data, loading, error } = usePayloadCollection('services', {
  where: {
    category: { equals: 'sockets' },
    status: { equals: 'published' }
  }
})

// Получить последние 5 статей блога
const { data, loading, error } = usePayloadCollection('blog-posts', {
  where: {
    status: { equals: 'published' }
  },
  limit: 5,
  sort: '-publishedAt'
})

*/
