/**
 * Initialize User Stats for Existing Admin
 * 
 * Adds user_stats record for the admin account.
 * Run with: npx tsx scripts/init-admin-stats.ts
 */

import { getUserById, initializeUserStats, getUserStats } from '@/lib/db/user-queries';

async function initAdminStats() {
  console.log('🚀 Initializing admin user stats...');
  
  const adminEmail = 'admin@novalojistik.com';
  const adminId = '6ed13b06-cfab-4b95-9d7e-6760631c6c82';

  try {
    // Check if user exists
    const user = await getUserById(adminId);
    if (!user) {
      console.log('❌ Admin user not found!');
      process.exit(1);
    }

    console.log('✅ Admin user found:', user.name);

    // Check if stats already exist
    const existingStats = await getUserStats(adminId);
    if (existingStats) {
      console.log('ℹ️  User stats already exist!');
      console.log('Stats:', {
        tickets_resolved: existingStats.tickets_resolved,
        tickets_assigned: existingStats.tickets_assigned,
        avg_resolution_time: existingStats.avg_resolution_time_minutes,
        first_response_time: existingStats.first_response_time_minutes,
        satisfaction: existingStats.customer_satisfaction_avg,
      });
      return;
    }

    // Initialize stats
    await initializeUserStats(adminId);
    console.log('✅ User stats initialized successfully!');

    // Verify
    const newStats = await getUserStats(adminId);
    if (newStats) {
      console.log('');
      console.log('Initialized stats:');
      console.log('  Tickets Resolved:', newStats.tickets_resolved);
      console.log('  Tickets Assigned:', newStats.tickets_assigned);
      console.log('  Avg Resolution Time:', newStats.avg_resolution_time_minutes || 'N/A');
      console.log('  First Response Time:', newStats.first_response_time_minutes || 'N/A');
      console.log('  Customer Satisfaction:', newStats.customer_satisfaction_avg || 'N/A');
    }
  } catch (error: any) {
    console.error('❌ Error initializing stats:', error.message || error);
    process.exit(1);
  }
}

initAdminStats();
