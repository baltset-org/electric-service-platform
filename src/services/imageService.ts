// Simple image service for storing header image settings
const STORAGE_KEY = 'site_header_image';
const API_URL = 'https://electro39.ru/api/settings';

export interface ImageSettings {
  headerImageUrl: string;
  updatedAt: string;
}

export const imageService = {
  // Save image URL to server AND localStorage
  saveImage: async (url: string): Promise<void> => {
    const settings: ImageSettings = {
      headerImageUrl: url,
      updatedAt: new Date().toISOString(),
    };
    
    // Save to localStorage for instant feedback
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    
    // Save to server for cross-device sync
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      
      if (!response.ok) {
        console.warn('Failed to save to server, using localStorage only');
      }
    } catch (error) {
      console.warn('Server unavailable, using localStorage only:', error);
    }
  },

  // Load image URL from server (with localStorage fallback)
  loadImage: async (): Promise<string | null> => {
    try {
      // Try loading from server first
      const response = await fetch(API_URL);
      if (response.ok) {
        const data = await response.json();
        if (data.headerImageUrl) {
          // Update localStorage with server data
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          return data.headerImageUrl;
        }
      }
    } catch (error) {
      console.warn('Failed to load from server, trying localStorage:', error);
    }
    
    // Fallback to localStorage
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;
      
      const settings: ImageSettings = JSON.parse(stored);
      return settings.headerImageUrl;
    } catch (error) {
      console.error('Error loading image from localStorage:', error);
      return null;
    }
  },

  // Clear stored image
  clearImage: (): void => {
    localStorage.removeItem(STORAGE_KEY);
  },
};
