import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../utils/supabase';

const router = Router();

// Endpoint to generate basic reports for the admin dashboard
// Protected by requireAuth middleware
router.get('/reports', requireAuth, async (req, res) => {
  try {
    // Basic authorization: Verify user is an admin
    const userId = req.user?.sub; // Supabase JWT stores user ID in 'sub'
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    // Generate report data
    // 1. Total Bookings count
    const { count: totalBookings } = await supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true });

    // 2. Total Revenue (sum of total_amount for completed bookings)
    const { data: revenueData } = await supabase
      .from('bookings')
      .select('total_amount')
      .eq('status', 'completed');
    
    const totalRevenue = revenueData?.reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;

    // 3. Status breakdown
    const { data: statusData } = await supabase
      .from('bookings')
      .select('status');
      
    const statusCounts = statusData?.reduce((acc: any, curr) => {
      acc[curr.status] = (acc[curr.status] || 0) + 1;
      return acc;
    }, {}) || {};

    return res.json({
      totalBookings: totalBookings || 0,
      totalRevenue,
      statusBreakdown: statusCounts,
      generatedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Error generating report:', error);
    return res.status(500).json({ error: error.message });
  }
});

export default router;
