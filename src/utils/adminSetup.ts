import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

// Interface for admin user data
interface AdminUser {
  uid: string;
  email: string;
  role: 'admin';
  fullName: string;
  department?: string;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Create an admin user in the users collection
 * This should be called after creating the user in Firebase Auth
 */
export const createAdminUser = async (adminData: Omit<AdminUser, 'createdAt' | 'updatedAt'>) => {
  try {
    const now = new Date().toISOString();
    const adminUser: AdminUser = {
      ...adminData,
      createdAt: now,
      updatedAt: now,
    };

    // Add to users collection
    await setDoc(doc(db, 'users', adminData.uid), adminUser);
    
    console.log('Admin user created successfully:', adminData.email);
    return true;
  } catch (error) {
    console.error('Error creating admin user:', error);
    throw error;
  }
};

/**
 * Example usage:
 * 
 * 1. First create the user in Firebase Auth (manually or programmatically)
 * 2. Then call this function with the user's data:
 * 
 * await createAdminUser({
 *   uid: 'firebase-auth-uid',
 *   email: 'admin@enkonix.com',
 *   role: 'admin',
 *   fullName: 'Admin User',
 *   department: 'IT',
 *   permissions: ['admin', 'manage_users', 'manage_employees', 'view_reports']
 * });
 */ 