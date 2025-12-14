import axiosInstance from './axiosInstance';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api/v1';

export interface RSSFeedItem {
  id: string;
  url: string;
  title: string;
  content_text: string;
  content_html?: string;
  date_published: string;
  authors: Array<{ name: string }>;
  image?: string;
  attachments?: Array<{ url: string }>;
  tags?: string[];
  isValidated?: boolean;
  validatedAt?: string | null;
  validatedBy?: string | null;
  isNew?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RSSFeedStats {
  totalItems: number;
  inserted: number;
  modified: number;
  matched: number;
  valid: number;
  invalid: number;
  feedTitle: string;
  feedDescription: string;
}

export interface RSSFeedResponse {
  items: RSSFeedItem[];
  count: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats?: RSSFeedStats;
}

export interface FetchRSSFeedResponse {
  items: RSSFeedItem[];
  stats: RSSFeedStats;
}

class RSSFeedAPI {
  private baseURL = `${API_BASE_URL}/rss-feeds`;

  // Get all RSS feed items from database with pagination
  async getRSSFeedItems(page: number = 1, limit: number = 20, params: Record<string, any> = {}): Promise<RSSFeedResponse> {
    try {
      const query = { page, limit, ...params };
      const response = await axiosInstance.get(this.baseURL, { params: query });
      return response.data.data;
    } catch (error) {
      console.error('Error fetching RSS feed items:', error);
      throw error;
    }
  }

  // Fetch fresh RSS feeds from rss.app and save to database
  async fetchRSSFeedFromRSSApp(): Promise<FetchRSSFeedResponse> {
    try {
      const response = await axiosInstance.get(`${this.baseURL}/fetch`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching RSS feed from rss.app:', error);
      throw error;
    }
  }

  // Delete RSS feed item by ID
  async deleteRSSFeedItem(id: string): Promise<void> {
    try {
      await axiosInstance.delete(`${this.baseURL}/${id}`);
    } catch (error) {
      console.error('Error deleting RSS feed item:', error);
      throw error;
    }
  }

  // Delete multiple RSS feed items
  async deleteMultipleRSSFeedItems(ids: string[]): Promise<{ deletedCount: number }> {
    try {
      const response = await axiosInstance.delete(`${this.baseURL}/bulk/delete`, {
        data: { ids }
      });
      return response.data.data;
    } catch (error) {
      console.error('Error deleting RSS feed items:', error);
      throw error;
    }
  }

}

export const rssFeedAPI = new RSSFeedAPI();

