import { toast } from '@/hooks/use-toast';

export interface ToastMessage {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
}

export class ToastService {
  /**
   * Show a success toast
   */
  static success(message: string, title?: string) {
    toast({
      title: title || 'Success',
      description: message,
      variant: 'success',
      duration: 5000,
    });
  }

  /**
   * Show an error toast
   */
  static error(message: string, title?: string) {
    toast({
      title: title || 'Error',
      description: message,
      variant: 'destructive',
      duration: 7000,
    });
  }

  /**
   * Show an info toast
   */
  static info(message: string, title?: string) {
    toast({
      title: title || 'Info',
      description: message,
      variant: 'default',
      duration: 5000,
    });
  }

  /**
   * Show a warning toast
   */
  static warning(message: string, title?: string) {
    toast({
      title: title || 'Warning',
      description: message,
      variant: 'default',
      duration: 6000,
    });
  }

  /**
   * Show a custom toast
   */
  static custom({ title, description, variant = 'default', duration = 5000 }: ToastMessage) {
    toast({
      title,
      description,
      variant,
      duration,
    });
  }

  /**
   * Handle API errors with proper error messages
   */
  static handleApiError(error: unknown, defaultMessage?: string) {
    let message = defaultMessage || 'An unexpected error occurred';
    
    if (error && typeof error === 'object' && 'response' in error) {
      const apiError = error as { response?: { data?: { message?: string; error?: string } } };
      if (apiError.response?.data?.message) {
        message = apiError.response.data.message;
      } else if (apiError.response?.data?.error) {
        message = apiError.response.data.error;
      }
    } else if (error && typeof error === 'object' && 'message' in error) {
      const errorWithMessage = error as { message: string };
      message = errorWithMessage.message;
    } else if (typeof error === 'string') {
      message = error;
    }

    this.error(message);
  }

  /**
   * Handle API success responses
   */
  static handleApiSuccess(response: unknown, defaultMessage?: string) {
    let message = defaultMessage || 'Operation completed successfully';
    
    if (response && typeof response === 'object' && 'message' in response) {
      const successResponse = response as { message: string };
      message = successResponse.message;
    } else if (response && typeof response === 'object' && 'data' in response) {
      const responseWithData = response as { data?: { message?: string } };
      if (responseWithData.data?.message) {
        message = responseWithData.data.message;
      }
    }

    this.success(message);
  }
}

// Default error messages for common scenarios
export const DEFAULT_MESSAGES = {
  FILE_TOO_LARGE: 'File size must be less than 30MB',
  INVALID_FILE_TYPE: 'Please select a valid file type',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'Please login to continue',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again',
  FILE_UPLOAD_SUCCESS: 'File uploaded successfully',
  FILE_PROCESSING_SUCCESS: 'File processed successfully',
  MCQ_GENERATION_SUCCESS: 'MCQs generated successfully',
  ANSWER_EVALUATION_SUCCESS: 'Answer evaluated successfully',
  LOGIN_SUCCESS: 'Logged in successfully',
  LOGOUT_SUCCESS: 'Logged out successfully',
  REGISTRATION_SUCCESS: 'Account created successfully',
  PROFILE_UPDATE_SUCCESS: 'Profile updated successfully',
} as const;
