// Notification service for study reminders
class NotificationService {
  private notificationPermission: NotificationPermission = "default";
  private scheduledNotifications: Map<string, NodeJS.Timeout> = new Map();

  constructor() {
    this.requestPermission();
  }

  async requestPermission(): Promise<boolean> {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications");
      return false;
    }

    if (Notification.permission === "granted") {
      this.notificationPermission = "granted";
      return true;
    }

    if (Notification.permission !== "denied") {
      const permission = await Notification.requestPermission();
      this.notificationPermission = permission;
      return permission === "granted";
    }

    return false;
  }

  scheduleNotification(
    id: string,
    title: string,
    body: string,
    scheduledTime: Date,
    options?: NotificationOptions
  ): void {
    if (this.notificationPermission !== "granted") {
      console.warn("Notification permission not granted");
      return;
    }

    // Clear existing notification with same ID
    this.cancelNotification(id);

    const now = new Date();
    const timeUntilNotification = scheduledTime.getTime() - now.getTime();

    if (timeUntilNotification <= 0) {
      // If time has passed, show immediately
      this.showNotification(title, body, options);
      return;
    }

    // Schedule notification
    const timeoutId = setTimeout(() => {
      this.showNotification(title, body, options);
      this.scheduledNotifications.delete(id);
    }, timeUntilNotification);

    this.scheduledNotifications.set(id, timeoutId);
  }

  showNotification(title: string, body: string, options?: NotificationOptions): void {
    if (this.notificationPermission !== "granted") {
      return;
    }

    const notification = new Notification(title, {
      body,
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: "study-reminder",
      requireInteraction: false,
      ...options,
    });

    // Auto-close after 5 seconds
    setTimeout(() => {
      notification.close();
    }, 5000);

    // Handle click
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }

  cancelNotification(id: string): void {
    const timeoutId = this.scheduledNotifications.get(id);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.scheduledNotifications.delete(id);
    }
  }

  cancelAllNotifications(): void {
    this.scheduledNotifications.forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    this.scheduledNotifications.clear();
  }

  scheduleStudyReminders(tasks: Array<{ date: string; time: string; subject: string; topic: string; type?: string }>): void {
    // Cancel all existing notifications
    this.cancelAllNotifications();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    tasks.forEach((task) => {
      const taskDate = new Date(task.date);
      taskDate.setHours(0, 0, 0, 0);

      // Only schedule for today and future dates
      if (taskDate >= today) {
        const [hours, minutes] = task.time.split(':').map(Number);
        const notificationTime = new Date(taskDate);
        notificationTime.setHours(hours, minutes, 0, 0);

        // Schedule 5 minutes before the study time
        const reminderTime = new Date(notificationTime.getTime() - 5 * 60 * 1000);

        const taskType = task.type === "mcq" 
          ? "MCQ Generation" 
          : task.type === "answer-writing" 
          ? "Answer Writing" 
          : "Study Session";

        const notificationId = `${task.date}-${task.time}-${task.subject}`;
        
        this.scheduleNotification(
          notificationId,
          `📚 ${taskType} Reminder`,
          `${task.subject}: ${task.topic} at ${task.time}`,
          reminderTime,
          {
            tag: notificationId,
          }
        );
      }
    });
  }
}

export const notificationService = new NotificationService();

