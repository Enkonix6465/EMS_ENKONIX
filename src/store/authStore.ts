import { create } from 'zustand';
import { 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import toast from 'react-hot-toast';

interface UserData {
  uid: string;
  email: string | null;
  role: string;
  fullName: string;
  department?: string;
  permissions: string[];
}

interface AuthState {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  setUserData: (userData: UserData | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  userData: null,
  loading: true,
  signIn: async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      set({ user: userCredential.user });
      
      // First check if user exists in users collection (admin)
      const usersRef = collection(db, 'users');
      const userQuery = query(usersRef, where('email', '==', email));
      const userSnapshot = await getDocs(userQuery);
      
      if (!userSnapshot.empty) {
        const userData = userSnapshot.docs[0].data() as UserData;
        set({ userData });
        return;
      }
      
      // If not in users collection, check employees collection
      const empSnap = await getDoc(doc(db, 'employees', email));
      if (empSnap.exists()) {
        const empData = empSnap.data();
        const userData: UserData = {
          uid: userCredential.user.uid,
          email: email,
          role: 'employee',
          fullName: empData.name || 'Employee',
          department: empData.department || '',
          permissions: ['employee']
        };
        set({ userData });
        return;
      }
      
      // If user not found in either collection, still allow login but with basic permissions
      const userData: UserData = {
        uid: userCredential.user.uid,
        email: email,
        role: 'user',
        fullName: 'User',
        permissions: ['basic']
      };
      set({ userData });
      
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw error; // Re-throw to let Login component handle the error
    }
  },
  signOut: async () => {
    try {
      await firebaseSignOut(auth);
      set({ user: null, userData: null });
      toast.success('Successfully signed out!');
    } catch (error: any) {
      console.error('Sign out error:', error);
      toast.error(error.message || 'Failed to sign out');
      throw error;
    }
  },
  setUser: (user) => set({ user, loading: false }),
  setUserData: (userData) => set({ userData }),
}));

// Initialize auth state listener
onAuthStateChanged(auth, async (user) => {
  const state = useAuthStore.getState();
  if (user) {
    // Fetch user data when auth state changes
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', user.email));
    const userSnapshot = await getDocs(userQuery);
    
    if (!userSnapshot.empty) {
      const userData = userSnapshot.docs[0].data() as UserData;
      state.setUserData(userData);
    } else {
      // Check employees collection
      const empSnap = await getDoc(doc(db, 'employees', user.email || ''));
      if (empSnap.exists()) {
        const empData = empSnap.data();
        const userData: UserData = {
          uid: user.uid,
          email: user.email,
          role: 'employee',
          fullName: empData.name || 'Employee',
          department: empData.department || '',
          permissions: ['employee']
        };
        state.setUserData(userData);
      } else {
        // Basic user data
        const userData: UserData = {
          uid: user.uid,
          email: user.email,
          role: 'user',
          fullName: 'User',
          permissions: ['basic']
        };
        state.setUserData(userData);
      }
    }
  } else {
    state.setUserData(null);
  }
  state.setUser(user);
});