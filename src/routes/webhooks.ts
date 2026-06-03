import { Router } from 'express';
import { WhatsAppService } from '../services/whatsapp';
import { supabase } from '../utils/supabase';

const router = Router();

// This endpoint is designed to be called by Supabase Database Webhooks
// Whenever a booking is inserted or updated.
router.post('/supabase/bookings', async (req, res) => {
  try {
    const payload = req.body;
    
    // Payload contains the new and old record for INSERT/UPDATE triggers
    const { type, record, old_record } = payload;
    
    if (!record) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    // Fetch the customer's phone number and the service name
    const { data: customer } = await supabase
      .from('profiles')
      .select('phone')
      .eq('id', record.customer_id)
      .single();

    const { data: service } = await supabase
      .from('services')
      .select('name')
      .eq('id', record.service_id)
      .single();

    const phone = customer?.phone;
    const serviceName = service?.name || 'Service';

    if (!phone) {
      console.log(`No phone number found for customer ${record.customer_id}. Skipping WhatsApp notification.`);
      return res.status(200).json({ message: 'Skipped - No phone number' });
    }

    // Handle INSERT (New Booking)
    if (type === 'INSERT') {
      await WhatsAppService.sendBookingConfirmation(phone, serviceName, record.scheduled_date);
    } 
    // Handle UPDATE (Status changed)
    else if (type === 'UPDATE') {
      const oldStatus = old_record?.status;
      const newStatus = record.status;
      
      if (newStatus !== oldStatus) {
        await WhatsAppService.sendStatusUpdate(phone, serviceName, newStatus);
      }
    }

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return res.status(500).json({ error: error.message });
  }
});

export default router;
