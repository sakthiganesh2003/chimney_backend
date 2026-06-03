// This is a stub for the WhatsApp notification service.
// You can integrate this with Twilio API for WhatsApp or the official Meta WhatsApp Cloud API.

export class WhatsAppService {
  /**
   * Send a WhatsApp message to a customer regarding their booking.
   * @param phone The customer's phone number (with country code, e.g., +1234567890)
   * @param message The message to send
   */
  static async sendMessage(phone: string, message: string): Promise<boolean> {
    try {
      console.log(`\n[WhatsApp Stub] Sending message to ${phone}:`);
      console.log(`"${message}"\n`);
      
      // TODO: Implement actual API call here
      // Example with Twilio:
      // const client = twilio(accountSid, authToken);
      // await client.messages.create({
      //   body: message,
      //   from: 'whatsapp:+14155238886',
      //   to: `whatsapp:${phone}`
      // });

      return true;
    } catch (error) {
      console.error('[WhatsApp Stub] Error sending message:', error);
      return false;
    }
  }

  static async sendBookingConfirmation(phone: string, serviceName: string, date: string) {
    const msg = `Hello from ChimneyCare! 🚀 Your booking for *${serviceName}* on ${new Date(date).toLocaleString()} has been confirmed. We will assign a technician shortly.`;
    return this.sendMessage(phone, msg);
  }

  static async sendStatusUpdate(phone: string, serviceName: string, status: string) {
    let msg = '';
    if (status === 'assigned') {
      msg = `Good news! A technician has been assigned to your *${serviceName}* booking. They will arrive at the scheduled time.`;
    } else if (status === 'completed') {
      msg = `Your *${serviceName}* is now completed! Thank you for choosing ChimneyCare. Please pay the technician via Cash or UPI.`;
    } else if (status === 'cancelled') {
      msg = `Your *${serviceName}* booking has been cancelled. Please contact us if you need further assistance.`;
    }
    
    if (msg) {
      return this.sendMessage(phone, msg);
    }
  }
}
