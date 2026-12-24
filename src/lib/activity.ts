import { prisma } from "./prisma";
import type { NotificationType } from "@prisma/client";

export async function logActivity(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        actorId: params.actorId || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        details: params.details || null,
      },
    });
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string | null;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type || "SYSTEM",
        link: params.link || null,
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
