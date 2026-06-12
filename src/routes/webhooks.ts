import { Router } from 'express';
import { WhatsAppService } from '../services/whatsapp';
import { supabase } from '../utils/supabase';
import dotenv from 'dotenv';

dotenv.config();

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

    // Determine the customer details
    let customerName = 'Customer';
    let customerPhone = record.guest_phone || '';

    // If customer_id is set, fetch details from profiles
    if (record.customer_id) {
      const { data: customer } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id', record.customer_id)
        .single();
      
      if (customer) {
        if (customer.full_name) customerName = customer.full_name;
        if (customer.phone) customerPhone = customer.phone;
      }
    } else if (record.guest_name) {
      customerName = record.guest_name;
    }

    // Fetch the service name
    const { data: service } = await supabase
      .from('services')
      .select('name')
      .eq('id', record.service_id)
      .single();

    const serviceName = service?.name || 'Chimney Service';
    const adminPhone = process.env.ADMIN_WHATSAPP_NUMBER || '919361564650';

    if (!customerPhone) {
      console.log(`No phone number found for booking ID ${record.id}. Skipping customer WhatsApp notification.`);
    }

    // Handle INSERT (New Booking)
    if (type === 'INSERT') {
      // 1. Notify Customer
      if (customerPhone) {
        await WhatsAppService.sendBookingConfirmation(
          customerPhone,
          customerName,
          serviceName,
          record.scheduled_date
        );
      }
      
      // 2. Notify Admin
      await WhatsAppService.sendAdminNewBooking(
        adminPhone,
        customerName,
        customerPhone || 'N/A',
        serviceName,
        record.scheduled_date
      );
    } 
    // Handle UPDATE (Status changed)
    else if (type === 'UPDATE') {
      const oldStatus = old_record?.status;
      const newStatus = record.status;
      
      if (newStatus && newStatus !== oldStatus) {
        // 1. Notify Customer
        if (customerPhone) {
          await WhatsAppService.sendStatusUpdate(
            customerPhone,
            customerName,
            serviceName,
            newStatus
          );
        }
        
        // 2. Notify Admin
        await WhatsAppService.sendAdminStatusUpdate(
          adminPhone,
          customerName,
          customerPhone || 'N/A',
          serviceName,
          newStatus
        );
      }
    }

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return res.status(500).json({ error: error.message });
  }
});

export default router;
