import { Injectable, Logger } from '@nestjs/common';
import { TicketStatus } from '../../common/enums/ticket-status.enum';

export interface PushNotificationPayload {
  ticketNumber: string;
  previousStatus?: string;
  newStatus: TicketStatus;
  recipientPhoneOrToken?: string;
  recipientEmail?: string;
  municipalityName: string;
  squadName?: string;
  message: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  /**
   * Despacha un evento asíncrono de notificación Push / SMS / Webhook.
   * Totalmente desacoplado de la transacción de base de datos para no bloquear la API.
   */
  async sendStatusChangeNotification(payload: PushNotificationPayload): Promise<void> {
    // Procesamiento en background asíncrono (no bloquea el return HTTP)
    setImmediate(async () => {
      try {
        this.logger.log(
          `[Push Notification Event] Ticket: ${payload.ticketNumber} -> Estado: ${payload.newStatus} | Mensaje: "${payload.message}" | Muni: ${payload.municipalityName}`,
        );

        // Simulación / Adaptador para Firebase Cloud Messaging (FCM) y Twilio SMS
        // En producción se inyecta admin.messaging().send() con token de dispositivo
        if (payload.recipientPhoneOrToken) {
          this.logger.log(
            `[FCM / SMS Gateway] Enviando push a dispositivo/teléfono: ${payload.recipientPhoneOrToken}`,
          );
        }
      } catch (err: any) {
        this.logger.error(`Error enviando notificación push: ${err.message}`, err.stack);
      }
    });
  }
}
