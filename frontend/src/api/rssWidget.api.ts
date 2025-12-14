import axiosInstance from './axiosInstance';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api/v1';

export interface RSSWidget {
  _id: string;
  widgetId: string;
  name: string;
  url: string;
  type: 'wall' | 'list' | 'carousel' | 'imageboard' | 'ticker' | 'magazine' | 'feed';
  enabled: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WidgetStatusUpdate {
  widgetId: string;
  enabled: boolean;
}

class RSSWidgetAPI {
  private baseURL = `${API_BASE_URL}/rss-widgets`;

  // Get all widgets (admin)
  async getAllWidgets(): Promise<{ widgets: RSSWidget[] }> {
    try {
      const response = await axiosInstance.get(this.baseURL);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching widgets:', error);
      throw error;
    }
  }

  // Get enabled widgets (public/user)
  async getEnabledWidgets(): Promise<{ widgets: RSSWidget[] }> {
    try {
      const response = await axiosInstance.get(`${this.baseURL}/enabled`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching enabled widgets:', error);
      throw error;
    }
  }

  // Update widget status
  async updateWidgetStatus(widgetId: string, enabled: boolean): Promise<{ widget: RSSWidget }> {
    try {
      const response = await axiosInstance.patch(`${this.baseURL}/${widgetId}/status`, { enabled });
      return response.data.data;
    } catch (error) {
      console.error('Error updating widget status:', error);
      throw error;
    }
  }

  // Bulk update widget statuses
  async bulkUpdateWidgetStatuses(widgetStatuses: WidgetStatusUpdate[]): Promise<{ widgets: RSSWidget[] }> {
    try {
      const response = await axiosInstance.patch(`${this.baseURL}/bulk-update`, {
        widgetStatuses
      });
      return response.data.data;
    } catch (error) {
      console.error('Error bulk updating widget statuses:', error);
      throw error;
    }
  }
}

export const rssWidgetAPI = new RSSWidgetAPI();

