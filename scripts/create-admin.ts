/**
 * Create Admin User Script
 * 
 * Creates an initial admin user for the system.
 * Run with: npx tsx scripts/create-admin.ts
 */

import { createUser } from '@/lib/db/user-queries';
import { CreateUserDto } from '@/types/auth';

async function createAdminUser() {
  console.log('🚀 Creating admin user...');
  
  const adminData: CreateUserDto = {
    email: 'admin@novalojistik.com',
    password: 'Admin123!', // Change this after first login
    name: 'Admin User',
    role: 'admin',
    department: 'Management',
    phone: '+90 555 000 0000',
  };

  try {
    const user = await createUser(adminData);
    
    if (user) {
      console.log('✅ Admin user created successfully!');
      console.log('');
      console.log('Login credentials:');
      console.log('  Email:', adminData.email);
      console.log('  Password:', adminData.password);
      console.log('');
      console.log('⚠️  Please change the password after first login!');
      console.log('');
      console.log('User details:');
      console.log('  ID:', user.id);
      console.log('  Name:', user.name);
      console.log('  Role:', user.role);
      console.log('  Department:', user.department);
    }
  } catch (error: any) {
    if (error.message?.includes('Email already exists')) {
      console.log('ℹ️  Admin user already exists!');
      console.log('');
      console.log('Default credentials:');
      console.log('  Email: admin@novalojistik.com');
      console.log('  Password: Admin123!');
    } else {
      console.error('❌ Error creating admin user:', error);
      process.exit(1);
    }
  }
}

createAdminUser();
