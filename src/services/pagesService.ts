// Simple pages service for storing dynamic pages
const STORAGE_KEY = 'site_pages';

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
}

export const pagesService = {
  // Get all pages
  getAllPages: (): Page[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      return JSON.parse(stored);
    } catch (error) {
      console.error('Error loading pages:', error);
      return [];
    }
  },

  // Get page by slug
  getPageBySlug: (slug: string): Page | null => {
    const pages = pagesService.getAllPages();
    return pages.find(p => p.slug === slug && p.status === 'published') || null;
  },

  // Get page by ID
  getPageById: (id: string): Page | null => {
    const pages = pagesService.getAllPages();
    return pages.find(p => p.id === id) || null;
  },

  // Save page
  savePage: (page: Omit<Page, 'id' | 'createdAt' | 'updatedAt'>): Page => {
    const pages = pagesService.getAllPages();
    const existingIndex = pages.findIndex(p => p.slug === page.slug);
    
    const now = new Date().toISOString();
    
    if (existingIndex >= 0) {
      // Update existing page
      const updatedPage = {
        ...pages[existingIndex],
        ...page,
        updatedAt: now,
      };
      pages[existingIndex] = updatedPage;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
      return updatedPage;
    } else {
      // Create new page
      const newPage: Page = {
        ...page,
        id: Date.now().toString(),
        createdAt: now,
        updatedAt: now,
      };
      pages.push(newPage);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
      return newPage;
    }
  },

  // Update page status
  updatePageStatus: (id: string, status: 'draft' | 'published'): Page | null => {
    const pages = pagesService.getAllPages();
    const pageIndex = pages.findIndex(p => p.id === id);
    
    if (pageIndex === -1) return null;
    
    pages[pageIndex] = {
      ...pages[pageIndex],
      status,
      updatedAt: new Date().toISOString(),
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
    return pages[pageIndex];
  },

  // Delete page
  deletePage: (id: string): boolean => {
    const pages = pagesService.getAllPages();
    const filtered = pages.filter(p => p.id !== id);
    
    if (filtered.length === pages.length) return false;
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },
};
