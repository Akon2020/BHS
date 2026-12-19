import api from "@/lib/axios";

export interface NotificationAdmin {
  idNotification: number;
  titre: string;
  corps: string;
  donnees?: { type?: string; id?: number; slug?: string } | null;
  lu: boolean;
  createdAt: string;
}

export const getMesNotifications = async (): Promise<{
  nonLues: number;
  notifications: NotificationAdmin[];
}> => {
  const res = await api.get("/api/notifications/mes-notifications");
  return res.data;
};

export const marquerNotificationLue = (id: number) =>
  api.patch(`/api/notifications/${id}/lue`);

export const marquerNotificationsLues = () =>
  api.patch("/api/notifications/lues-toutes");
