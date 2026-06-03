export declare class WhatsAppService {
    /**
     * Send a WhatsApp message to a customer regarding their booking.
     * @param phone The customer's phone number (with country code, e.g., +1234567890)
     * @param message The message to send
     */
    static sendMessage(phone: string, message: string): Promise<boolean>;
    static sendBookingConfirmation(phone: string, serviceName: string, date: string): Promise<boolean>;
    static sendStatusUpdate(phone: string, serviceName: string, status: string): Promise<boolean | undefined>;
}
//# sourceMappingURL=whatsapp.d.ts.