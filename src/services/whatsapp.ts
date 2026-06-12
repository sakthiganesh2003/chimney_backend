import dotenv from 'dotenv';
dotenv.config();

export class WhatsAppService {
  /**
   * Helper to format phone number to digits only (e.g. +91 93615 64650 -> 919361564650)
   */
  private static formatToDigits(phone: string): string {
    let digits = phone.replace(/[^0-9]/g, '');
    // If it's a 10-digit Indian number, automatically prefix with 91
    if (digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
  }

  /**
   * Helper to format phone number for Twilio (requires E.164, e.g. +919361564650)
   */
  private static formatToE164(phone: string): string {
    const digits = this.formatToDigits(phone);
    if (digits.startsWith('+')) return digits;
    return `+${digits}`;
  }

  /**
   * Send a WhatsApp message to a number using the active provider configured in environment variables.
   * @param phone The recipient's phone number
   * @param message The text message to send
   */
  static async sendMessage(phone: string, message: string): Promise<boolean> {
    const cleanDigits = this.formatToDigits(phone);
    
    // 1. Meta WhatsApp Cloud API Provider
    if (process.env.META_ACCESS_TOKEN && process.env.META_PHONE_NUMBER_ID) {
      try {
        const token = process.env.META_ACCESS_TOKEN;
        const phoneId = process.env.META_PHONE_NUMBER_ID;
        const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`;
        
        console.log(`[WhatsApp Meta API] Sending message to ${cleanDigits}...`);
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: cleanDigits,
            type: 'text',
            text: { body: message }
          })
        });

        const resData = await response.json();
        if (response.ok) {
          console.log('[WhatsApp Meta API] Message sent successfully!');
          return true;
        } else {
          console.error('[WhatsApp Meta API] Failed to send message:', resData);
        }
      } catch (err) {
        console.error('[WhatsApp Meta API] Network/Request Error:', err);
      }
    }

    // 2. Twilio API Provider
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
      try {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        const from = process.env.TWILIO_FROM_NUMBER;
        const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
        const e164Phone = this.formatToE164(phone);
        const e164From = this.formatToE164(from);

        console.log(`[WhatsApp Twilio API] Sending message from ${e164From} to ${e164Phone}...`);
        const auth = Buffer.from(`${sid}:${token}`).toString('base64');
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: `whatsapp:${e164Phone}`,
            From: `whatsapp:${e164From}`,
            Body: message
          })
        });

        const resText = await response.text();
        if (response.ok) {
          console.log('[WhatsApp Twilio API] Message sent successfully!');
          return true;
        } else {
          console.error('[WhatsApp Twilio API] Failed to send message:', resText);
        }
      } catch (err) {
        console.error('[WhatsApp Twilio API] Network/Request Error:', err);
      }
    }

    // 3. CallMeBot API Provider (Default/Fallback)
    const callmebotKey = process.env.CALLMEBOT_API_KEY;
    if (callmebotKey && !callmebotKey.startsWith('sk-proj-')) {
      try {
        console.log(`[WhatsApp CallMeBot API] Sending message to ${cleanDigits}...`);
        const url = `https://api.callmebot.com/whatsapp.php?phone=${cleanDigits}&text=${encodeURIComponent(message)}&apikey=${callmebotKey}`;
        const response = await fetch(url);
        const text = await response.text();
        
        if (response.ok && text.toLowerCase().includes('message sent')) {
          console.log('[WhatsApp CallMeBot API] Message sent successfully!');
          return true;
        } else {
          console.error('[WhatsApp CallMeBot API] Error or invalid response:', text);
        }
      } catch (err) {
        console.error('[WhatsApp CallMeBot API] Network/Request Error:', err);
      }
    }

    // 4. Stubs / Warning Fallback
    console.log(`\n[WhatsApp STUB/FALLBACK] Sending message to ${phone}:`);
    console.log(`"${message}"\n`);
    return true;
  }

  /**
   * Send booking confirmation message to the customer
   */
  static async sendBookingConfirmation(phone: string, customerName: string, serviceName: string, date: string): Promise<boolean> {
    const formattedDate = new Date(date).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
    
    const msg = `Hello ${customerName}! 🚀 Your booking for *${serviceName}* on ${formattedDate} has been confirmed. We will assign a technician shortly. - Chimney Doctors`;
    return this.sendMessage(phone, msg);
  }

  /**
   * Send status update message to the customer
   */
  static async sendStatusUpdate(phone: string, customerName: string, serviceName: string, status: string): Promise<boolean> {
    let msg = '';
    const newStatus = status.replace('_', ' ').toUpperCase();
    
    if (status === 'confirmed' || status === 'in_progress') {
      msg = `Good news ${customerName}! Your booking for *${serviceName}* is now *${newStatus}*. Our technician will serve you at the scheduled time. - Chimney Doctors`;
    } else if (status === 'completed') {
      msg = `Hello ${customerName}! Your *${serviceName}* service has been completed successfully! 🎉 Thank you for choosing Chimney Doctors. Please pay the technician via Cash or UPI.`;
    } else if (status === 'cancelled') {
      msg = `Hello ${customerName}, your booking for *${serviceName}* has been cancelled. Please contact us if you need further assistance. - Chimney Doctors`;
    } else {
      msg = `Hello ${customerName}, your booking status for *${serviceName}* has been updated to *${newStatus}*. - Chimney Doctors`;
    }
    
    return this.sendMessage(phone, msg);
  }

  /**
   * Send new booking notification to the admin
   */
  static async sendAdminNewBooking(
    adminPhone: string,
    customerName: string,
    customerPhone: string,
    serviceName: string,
    date: string
  ): Promise<boolean> {
    const formattedDate = new Date(date).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
    
    const lines = [
      `🔔 *New Booking — Chimney Doctors*`,
      ``,
      `👤 Customer: ${customerName}`,
      `📞 Phone:    ${customerPhone}`,
      `🛠 Service:  ${serviceName}`,
      `📅 Date:     ${formattedDate}`,
      `💬 Chat:     https://wa.me/91${customerPhone.replace(/[^0-9]/g, '')}`
    ].join('\n');
    
    return this.sendMessage(adminPhone, lines);
  }

  /**
   * Send booking update notification to the admin
   */
  static async sendAdminStatusUpdate(
    adminPhone: string,
    customerName: string,
    customerPhone: string,
    serviceName: string,
    status: string
  ): Promise<boolean> {
    const newStatus = status.replace('_', ' ').toUpperCase();
    const lines = [
      `🔄 *Booking Updated — Chimney Doctors*`,
      ``,
      `👤 Customer: ${customerName}`,
      `📞 Phone:    ${customerPhone}`,
      `🛠 Service:  ${serviceName}`,
      `📅 Status:   *${newStatus}*`,
      `💬 Chat:     https://wa.me/91${customerPhone.replace(/[^0-9]/g, '')}`
    ].join('\n');
    
    return this.sendMessage(adminPhone, lines);
  }
}
