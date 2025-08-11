import React, { useState, useEffect } from 'react';
import { useThemeStore } from '../store/themeStore';
import { 
  Sun, Moon, Settings as SettingsIcon, 
  Users, Shield, Building2, UserPlus, 
  Trash2, Edit, Save, X, Lock
} from 'lucide-react';
import { 
  getAuth, 
  updatePassword, 
  EmailAuthProvider, 
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  getFirestore,
  updateDoc,
  addDoc,
  writeBatch,
  serverTimestamp
} from "firebase/firestore";

// Types
type UserRole = 'admin' | 'manager' | 'employee';

interface User {
  id: string;
  email: string;
  role: UserRole;
  department?: string;
  displayName?: string;
  photoURL?: string;
  createdAt: Date;
  lastLogin?: Date;
  isActive: boolean;
  disabledAt?: Date;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: {
    view: string[];
    edit: string[];
    delete: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

interface Department {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface PendingInvite {
  id: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  expiresAt: Date;
}

// Mock data for modules that can have permissions
const MODULES = [
  'dashboard',
  'attendance',
  'leave',
  'payroll',
  'reports',
  'settings',
  'employees',
  'departments',
  'roles'
];

// Default roles with basic permissions
const DEFAULT_ROLES = [
  {
    id: '1',
    name: 'Admin',
    description: 'Full access to all features and settings',
    permissions: {
      view: ['all'],
      edit: ['all'],
      delete: ['all']
    },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: '2',
    name: 'Manager',
    description: 'Can manage team members and view reports',
    permissions: {
      view: ['dashboard', 'team', 'reports', 'attendance', 'leave'],
      edit: ['team', 'attendance', 'leave'],
      delete: []
    },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: '3',
    name: 'Employee',
    description: 'Basic access to view own data and request time off',
    permissions: {
      view: ['dashboard', 'profile', 'attendance', 'leave'],
      edit: ['profile'],
      delete: []
    },
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

// Default departments
const DEFAULT_DEPARTMENTS: Department[] = [
  { id: 'dept-1', name: 'Engineering', description: 'Software development and technical operations', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-2', name: 'Human Resources', description: 'People operations and talent management', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-3', name: 'Marketing', description: 'Branding, content, and growth marketing', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-4', name: 'Sales', description: 'Customer acquisition and account management', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-5', name: 'Product', description: 'Product management and design', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-6', name: 'Finance', description: 'Financial operations and planning', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-7', name: 'Customer Success', description: 'Customer support and success', createdAt: new Date(), updatedAt: new Date() },
  { id: 'dept-8', name: 'Operations', description: 'Business operations and strategy', createdAt: new Date(), updatedAt: new Date() },
];

const Settings: React.FC = () => {
  const { theme, setTheme } = useThemeStore();
  const [activeTab, setActiveTab] = useState<'appearance' | 'security' | 'access'>('appearance');
  const [accessTab, setAccessTab] = useState<'users' | 'roles' | 'departments'>('users');
  
  // Form states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changeMsg, setChangeMsg] = useState("");
  
  // Access Control states
  // User and role management
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>(DEFAULT_ROLES as Role[]);
  const [activeRoleEdit, setActiveRoleEdit] = useState<string | null>(null);
  
  // Invitation states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('employee');
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  
  // Render status message for invitations
  const renderStatusMessage = () => {
    if (inviteError) {
      return (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {inviteError}
        </div>
      );
    }
    if (inviteSuccess) {
      return (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {inviteSuccess}
        </div>
      );
    }
    return null;
  };
  
  // Department management
  const [departments, setDepartments] = useState<Department[]>(DEFAULT_DEPARTMENTS);
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [showManageMembersModal, setShowManageMembersModal] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  // Removed unused isLoading state
  
  // UI state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [showAddDeptModal, setShowAddDeptModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');
  
  const auth = getAuth();
  const user = auth.currentUser;
  const db = getFirestore();
  
  // Load users, roles, and pending invites from Firestore
  useEffect(() => {
    if (!user || activeTab !== 'access') return;
    
    const loadData = async () => {
      try {
        // Load users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData = usersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          lastLogin: doc.data().lastLogin?.toDate()
        })) as User[];
        
        // Load roles if they exist, otherwise use defaults
        const rolesRef = collection(db, 'roles');
        const rolesSnapshot = await getDocs(rolesRef);
        let rolesData = [...DEFAULT_ROLES];
        
        if (!rolesSnapshot.empty) {
          rolesData = rolesSnapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name || '',
            description: doc.data().description || '',
            permissions: doc.data().permissions || { view: [], edit: [], delete: [] },
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date()
          })) as Role[];
        } else {
          // Save default roles to Firestore if they don't exist
          const batch = writeBatch(db);
          for (const role of DEFAULT_ROLES) {
            const roleRef = doc(rolesRef);
            batch.set(roleRef, {
              ...role,
              id: roleRef.id,
              description: role.description || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
          await batch.commit();
          rolesData = DEFAULT_ROLES;
        }
        
        setUsers(usersData);
        setRoles(rolesData);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    
    loadData();
  }, [activeTab, user, db]);
  
  // Load pending invites with proper error handling and types
  useEffect(() => {
    const loadPendingInvites = async () => {
      try {
        const invitesRef = collection(db, 'pendingInvites');
        const invitesSnapshot = await getDocs(invitesRef);
        const pendingInvitesData: PendingInvite[] = [];
        
        invitesSnapshot.forEach((doc) => {
          const data = doc.data();
          // Ensure all required fields are present with proper types
          const invite: PendingInvite = {
            id: doc.id,
            email: data.email || '',
            role: (data.role as UserRole) || 'employee',
            createdAt: data.createdAt?.toDate() || new Date(),
            expiresAt: data.expiresAt?.toDate() || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          };
          pendingInvitesData.push(invite);
        });
        
        setPendingInvites(pendingInvitesData);
      } catch (error) {
        console.error('Error loading pending invites:', error);
        setInviteError('Failed to load pending invites');
        setTimeout(() => setInviteError(''), 5000);
      }
    };

    if (activeTab === 'access') {
      loadPendingInvites();
    }
  }, [activeTab, setInviteError]);
  
  // Handle canceling invitation
  const handleCancelInvite = async (inviteId: string) => {
    if (!window.confirm('Are you sure you want to cancel this invitation?')) return;
    
    try {
      const invite = pendingInvites.find((inv: PendingInvite) => inv.id === inviteId);
      if (!invite) {
        console.error('Invite not found');
        return;
      }
      
      // Delete the pending invite
      await deleteDoc(doc(db, 'pendingInvites', inviteId));
      
      setPendingInvites(pendingInvites.filter((inv: PendingInvite) => inv.id !== inviteId));
      
      setInviteSuccess('Invitation cancelled');
      setTimeout(() => setInviteSuccess(''), 5000);
    } catch (error) {
      console.error('Error cancelling invite:', error);
      setInviteError('Failed to cancel invitation');
      setTimeout(() => setInviteError(''), 5000);
    }
  };
  
  // Handle user invitation
  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inviteEmail || !inviteRole) {
      setInviteError('Please fill in all fields');
      return;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      setInviteError('Please enter a valid email address');
      return;
    }
    
    setIsInviting(true);
    setInviteError('');
    setInviteSuccess('');
    
    try {
      // Create a temporary password
      const tempPassword = Math.random().toString(36).slice(-10);
      
      // Create user in Firebase Auth
      const { user: newUser } = await createUserWithEmailAndPassword(auth, inviteEmail, tempPassword);
      
      // Create user document in Firestore
      const userData = {
        email: inviteEmail,
        role: inviteRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isActive: false // User needs to complete setup
      };
      
      await setDoc(doc(db, 'users', newUser.uid), userData);
      
      // Create a pending invite record
      const inviteData = {
        email: inviteEmail,
        role: inviteRole,
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        status: 'pending'
      };
      
      await addDoc(collection(db, 'pendingInvites'), inviteData);
      
      // Send password reset email (this will allow user to set their own password)
      await sendPasswordResetEmail(auth, inviteEmail);
      
      setInviteSuccess(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      
      // Refresh the users list
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersData = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        lastLogin: doc.data().lastLogin?.toDate()
      })) as User[];
      setUsers(usersData);
      
      // Refresh pending invites
      const invitesSnapshot = await getDocs(collection(db, 'pendingInvites'));
      const invitesData = invitesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        expiresAt: doc.data().expiresAt?.toDate() || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }));
      setPendingInvites(invitesData);
      
    } catch (error: any) {
      console.error('Error inviting user:', error);
      setInviteError(error.message || 'Failed to send invitation');
    } finally {
      setIsInviting(false);
    }
  };
  
  // Resend invitation
  const handleResendInvite = async (inviteId: string) => {
    try {
      const invite = pendingInvites.find((inv: PendingInvite) => inv.id === inviteId);
      if (!invite) {
        console.error('Invite not found');
        return;
      }

      // Resend the password reset email
      await sendPasswordResetEmail(auth, invite.email);
      
      // Update the expiry time (extend by 7 days)
      const newExpiry = new Date();
      newExpiry.setDate(newExpiry.getDate() + 7);
      
      await updateDoc(doc(db, 'pendingInvites', inviteId), {
        expiresAt: newExpiry,
        updatedAt: serverTimestamp()
      });
      
      setPendingInvites(pendingInvites.map((inv: PendingInvite) => 
        inv.id === inviteId ? { ...inv, expiresAt: newExpiry } : inv
      ));
      
      setInviteSuccess(`Invitation resent to ${invite.email}`);
      setTimeout(() => setInviteSuccess(''), 5000);
    } catch (error) {
      console.error('Error resending invite:', error);
      setTimeout(() => setInviteError(''), 5000);
    }
  };
  
  // Toggle permission for a role and save to Firestore
  const togglePermission = async (roleId: string, type: 'view' | 'edit' | 'delete', module: string) => {
    const updatedRoles = roles.map(role => {
      if (role.id === roleId) {
        const permissions = { ...role.permissions };
        const index = permissions[type].indexOf(module);
        
        if (index === -1) {
          permissions[type].push(module);
          if (module === 'all') {
            permissions[type] = ['all'];
          } else if (permissions[type].includes('all')) {
            permissions[type] = permissions[type].filter(m => m !== 'all');
            permissions[type].push(module);
          }
        } else {
          permissions[type] = permissions[type].filter(m => m !== module);
        }
        
        return {
          ...role,
          permissions,
          updatedAt: new Date()
        };
      }
      return role;
    });
    
    setRoles(updatedRoles);
    
    // Update in Firestore
    try {
      const roleRef = doc(db, 'roles', roleId);
      const role = updatedRoles.find(r => r.id === roleId);
      if (role) {
        await updateDoc(roleRef, {
          permissions: role.permissions,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error('Error updating role permissions:', error);
      // Revert on error
      setRoles(roles);
    }
  };

  // Check if a role has a specific permission
  const hasPermission = (role: Role, type: 'view' | 'edit' | 'delete', module: string) => {
    return role.permissions[type].includes('all') || role.permissions[type].includes(module);
  };

  // Add a new role to Firestore
  const addNewRole = async (roleName: string) => {
    try {
      const roleRef = doc(collection(db, 'roles'));
      const newRole: Role = {
        id: roleRef.id,
        name: roleName,
        description: '',
        permissions: { view: [], edit: [], delete: [] },
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await setDoc(roleRef, {
        ...newRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      setRoles([...roles, newRole]);
      return true;
    } catch (error) {
      console.error('Error adding new role:', error);
      return false;
    }
  };
  
  // Update role name and description
  const updateRole = async (roleId: string, updates: Partial<Role>) => {
    try {
      const updatedRoles = roles.map(role => 
        role.id === roleId 
          ? { ...role, ...updates, updatedAt: new Date() }
          : role
      );
      
      setRoles(updatedRoles);
      
      const roleRef = doc(db, 'roles', roleId);
      await updateDoc(roleRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
      
      return true;
    } catch (error) {
      console.error('Error updating role:', error);
      return false;
    }
  };
  
  // Delete a role
  const deleteRole = async (roleId: string) => {
    try {
      // Check if any users have this role
      const usersWithRole = users.filter(user => user.role === roleId);
      if (usersWithRole.length > 0) {
        alert('Cannot delete role that is assigned to users');
        return false;
      }
      
      await deleteDoc(doc(db, 'roles', roleId));
      setRoles(roles.filter(role => role.id !== roleId));
      return true;
    } catch (error) {
      console.error('Error deleting role:', error);
      return false;
    }
  };
  
  // Function to assign a role to a user
  const assignUserRole = async (userId: string, roleId: string) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { role: roleId });
      
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: roleId as UserRole } : user
      ));
    } catch (error) {
      console.error('Error updating user role:', error);
    }
  };

  // Function to update user's department
  const updateUserDepartment = async (userId: string, departmentId: string | null) => {
    try {
      const userRef = doc(db, 'users', userId);
      const updateData = departmentId ? { department: departmentId } : { department: null };
      await updateDoc(userRef, updateData);
      
      setUsers(users.map(user => 
        user.id === userId ? { ...user, department: departmentId || undefined } : user
      ));
      
      return true;
    } catch (error) {
      console.error('Error updating user department:', error);
      return false;
    }
  };

  // Function to handle adding/removing users from department
  const handleUpdateDepartmentMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptId) return;
    
    try {
      // Get all users in the department
      const currentDeptUsers = users
        .filter(user => user.department === selectedDeptId)
        .map(user => user.id);
      
      // Find users to add and remove
      const usersToAdd = selectedUsers.filter(id => !currentDeptUsers.includes(id));
      const usersToRemove = currentDeptUsers.filter(id => !selectedUsers.includes(id));
      
      // Batch update all changes
      const batch = writeBatch(db);
      
      // Add new users to department
      for (const userId of usersToAdd) {
        const userRef = doc(db, 'users', userId);
        batch.update(userRef, { department: selectedDeptId });
      }
      
      // Remove users from department
      for (const userId of usersToRemove) {
        const userRef = doc(db, 'users', userId);
        batch.update(userRef, { department: null });
      }
      
      await batch.commit();
      
      // Update local state
      setUsers(users.map(user => {
        if (usersToAdd.includes(user.id)) {
          return { ...user, department: selectedDeptId };
        } else if (usersToRemove.includes(user.id)) {
          const { department: _, ...rest } = user;
          return rest as User;
        }
        return user;
      }));
      
      setShowManageMembersModal(false);
      setSelectedDeptId(null);
      setSelectedUsers([]);
      
    } catch (error) {
      console.error('Error updating department members:', error);
    }
  };

  // Load users, roles, and departments from Firestore
  useEffect(() => {
    if (!user || activeTab !== 'access') return;
    
    const loadData = async () => {
      setIsLoading(true);
      try {
        // Load users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData = usersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
          lastLogin: doc.data().lastLogin?.toDate()
        })) as User[];
        
        // Load roles if they exist, otherwise use defaults
        const rolesRef = collection(db, 'roles');
        const rolesSnapshot = await getDocs(rolesRef);
        let rolesData = [...DEFAULT_ROLES];
        
        if (!rolesSnapshot.empty) {
          rolesData = rolesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date()
          })) as Role[];
        } else {
          // Save default roles to Firestore if they don't exist
          const batch = writeBatch(db);
          DEFAULT_ROLES.forEach(role => {
            const roleRef = doc(rolesRef);
            batch.set(roleRef, {
              ...role,
              id: roleRef.id,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          });
          await batch.commit();
          rolesData = DEFAULT_ROLES;
        }
        
        setUsers(usersData);
        setRoles(rolesData);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [activeTab, user]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeMsg("");
    if (!user || !user.email) return setChangeMsg("No user logged in.");
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      setChangeMsg("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: any) {
      setChangeMsg(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage your application preferences
        </p>
      </div>

      {/* Main Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('appearance')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'appearance'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Appearance
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'security'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Security
          </button>
          <button
            onClick={() => setActiveTab('access')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'access'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Access Control
          </button>
        </nav>
      </div>

      {activeTab === 'appearance' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <SettingsIcon className="h-5 w-5 mr-2" />
              Appearance
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Theme
                </label>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center p-4 rounded-lg border-2 transition-colors ${
                      theme === 'light'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800'
                    }`}
                  >
                    <Sun className={`h-5 w-5 mr-2 ${
                      theme === 'light' ? 'text-blue-500' : 'text-gray-400 dark:text-gray-500'
                    }`} />
                    <span className={`text-sm font-medium ${
                      theme === 'light'
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-gray-900 dark:text-gray-300'
                    }`}>
                      Light Mode
                    </span>
                  </button>

                  <button
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center p-4 rounded-lg border-2 transition-colors ${
                      theme === 'dark'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800'
                    }`}
                  >
                    <Moon className={`h-5 w-5 mr-2 ${
                      theme === 'dark' ? 'text-blue-500' : 'text-gray-400 dark:text-gray-500'
                    }`} />
                    <span className={`text-sm font-medium ${
                      theme === 'dark'
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-gray-900 dark:text-gray-300'
                    }`}>
                      Dark Mode
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Lock className="h-5 w-5 mr-2" />
              Security Settings
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  placeholder="Enter current password"
                  className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  placeholder="Enter new password"
                  className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <button 
                type="submit" 
                className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition-colors"
              >
                Update Password
              </button>
            </form>
            {changeMsg && (
              <div className={`mt-4 text-sm ${changeMsg.includes('success') ? 'text-green-600' : 'text-red-500'}`}>
                {changeMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'access' && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <div className="p-6">
            <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => setAccessTab('users')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                    accessTab === 'users'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Users
                </button>
                <button
                  onClick={() => setAccessTab('roles')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                    accessTab === 'roles'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Roles & Permissions
                </button>
                <button
                  onClick={() => setAccessTab('departments')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                    accessTab === 'departments'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Departments
                </button>
              </nav>
            </div>

            {accessTab === 'users' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-md font-medium text-gray-900 dark:text-white">User Management</h3>
                  <button 
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => setShowInviteModal(true)}
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Invite User
                  </button>
                </div>
                
                <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Last Login
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <img 
                                  className="h-10 w-10 rounded-full" 
                                  src={user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email)}&background=random`} 
                                  alt="" 
                                />
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {user.displayName || 'No name'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {user.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <select
                              className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                              value={user.role}
                              onChange={(e) => assignUserRole(user.id, e.target.value)}
                            >
                              {roles.map((role) => (
                                <option key={role.id} value={role.id}>
                                  {role.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {user.lastLogin ? user.lastLogin.toLocaleString() : 'Never'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {accessTab === 'roles' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-md font-medium text-gray-900 dark:text-white">Roles & Permissions</h3>
                  <button 
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => setShowAddRoleModal(true)}
                  >
                    <Shield className="h-4 w-4 mr-1" />
                    Add Role
                  </button>
                </div>

                <div className="space-y-4">
                  {roles.map((role) => (
                    <div key={role.id} className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
                      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
                        <div>
                          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
                            {role.name}
                          </h3>
                          <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
                            {role.description || 'No description provided'}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                              {activeRoleEdit === role.id ? (
                                <>
                                  <button
                                    type="button"
                                    className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 mr-2"
                                    onClick={async () => {
                                      const newName = window.prompt('Enter new role name:', role.name);
                                      if (newName && newName !== role.name) {
                                        const success = await updateRole(role.id, { name: newName });
                                        if (success) setActiveRoleEdit(null);
                                      } else {
                                        setActiveRoleEdit(null);
                                      }
                                    }}
                                  >
                                    <Save className="h-3 w-3 mr-1" />
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    onClick={() => setActiveRoleEdit(null)}
                                  >
                                    <X className="h-3 w-3 mr-1" />
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 mr-2"
                                  onClick={() => setActiveRoleEdit(role.id)}
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                onClick={async () => {
                                  if (window.confirm(`Are you sure you want to delete the "${role.name}" role?`)) {
                                    await deleteRole(role.id);
                                  }
                                }}
                                disabled={['admin', 'manager', 'employee'].some(name => 
                                  role.name.toLowerCase().includes(name.toLowerCase())
                                )}
                              >                          <Trash2 className="h-3 w-3 mr-1" />
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="border-t border-gray-200 dark:border-gray-700">
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                  Module
                                </th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                  View
                                </th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                  Edit
                                </th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                  Delete
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                              {MODULES.map((module) => (
                                <tr key={module}>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                                    {module.charAt(0).toUpperCase() + module.slice(1)}
                                  </td>
                                  {(['view', 'edit', 'delete'] as const).map((permissionType) => (
                                    <td key={permissionType} className="px-6 py-4 whitespace-nowrap text-center">
                                      <input
                                        type="checkbox"
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        checked={hasPermission(role, permissionType, module) || hasPermission(role, permissionType, 'all')}
                                        onChange={() => togglePermission(role.id, permissionType, module)}
                                        disabled={permissionType === 'delete' && !hasPermission(role, 'edit', module) && !hasPermission(role, 'edit', 'all')}
                                      />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {accessTab === 'departments' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">Departments</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {departments.length} department{departments.length !== 1 ? 's' : ''} in total
                    </p>
                  </div>
                  <button 
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => setShowAddDeptModal(true)}
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Add Department
                  </button>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Department
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Description
                        </th>
                       
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {departments.map((dept) => {
                        const memberCount = users.filter(u => u.department === dept.id).length;
                        return (
                          <tr key={dept.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {dept.name}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                                {dept.description || 'No description'}
                              </div>
                            </td>
                           
                          
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3 text-center">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">
                Add New Role
              </h3>
              <div className="mt-2 px-7 py-3">
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (newRoleName.trim()) {
                    await addNewRole(newRoleName);
                    setNewRoleName('');
                    setShowAddRoleModal(false);
                  }
                }}>
                  <div className="mb-4">
                    <label htmlFor="roleName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-left mb-1">
                      Role Name
                    </label>
                    <input
                      type="text"
                      id="roleName"
                      className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                      placeholder="e.g., HR Manager"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      onClick={() => {
                        setNewRoleName('');
                        setShowAddRoleModal(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Add Role
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3 text-center">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">
                Invite New User
              </h3>
              <div className="mt-2 px-7 py-3">
                <form onSubmit={handleInviteUser}>
                  <div className="mb-4">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-left mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                      placeholder="user@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-left mb-1">
                      Role
                    </label>
                    <select
                      id="role"
                      className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as UserRole)}
                      required
                    >
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                      <option value="employee">Employee</option>
                    </select>
                  </div>
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      onClick={() => setShowInviteModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      disabled={isInviting}
                    >
                      {isInviting ? 'Sending Invite...' : 'Send Invite'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Department Modal */}
      {showAddDeptModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3 text-center">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">
                Add New Department
              </h3>
              <div className="mt-2 px-7 py-3">
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (newDeptName.trim()) {
                    const newDept: Department = {
                      id: `dept-${Date.now()}`,
                      name: newDeptName,
                      description: newDeptDesc,
                      createdAt: new Date(),
                      updatedAt: new Date()
                    };
                    setDepartments([...departments, newDept]);
                    setNewDeptName('');
                    setNewDeptDesc('');
                    setShowAddDeptModal(false);
                  }
                }}>
                  <div className="mb-4">
                    <label htmlFor="deptName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-left mb-1">
                      Department Name
                    </label>
                    <input
                      type="text"
                      id="deptName"
                      className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                      placeholder="e.g., Human Resources"
                      value={newDeptName}
                      onChange={(e) => setNewDeptName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label htmlFor="deptDesc" className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-left mb-1">
                      Description (Optional)
                    </label>
                    <textarea
                      id="deptDesc"
                      rows={3}
                      className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                      placeholder="Brief description of the department"
                      value={newDeptDesc}
                      onChange={(e) => setNewDeptDesc(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      onClick={() => {
                        setNewDeptName('');
                        setNewDeptDesc('');
                        setShowAddDeptModal(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Add Department
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Department Members Modal */}
      {showManageMembersModal && selectedDeptId && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-1/2 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
                  Manage Department Members
                </h3>
                <button 
                  onClick={() => {
                    setShowManageMembersModal(false);
                    setSelectedDeptId(null);
                    setSelectedUsers([]);
                  }}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <div className="mt-2">
                <form onSubmit={handleUpdateDepartmentMembers}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Select Members
                    </label>
                    <div className="max-h-60 overflow-y-auto border rounded-md p-2 bg-white dark:bg-gray-700">
                      {users.map(user => (
                        <div key={user.id} className="flex items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded">
                          <input
                            type="checkbox"
                            id={`user-${user.id}`}
                            checked={selectedUsers.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUsers([...selectedUsers, user.id]);
                              } else {
                                setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                              }
                            }}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor={`user-${user.id}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                            <div className="font-medium">{user.displayName || user.email.split('@')[0]}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{user.email}</div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
                    <button
                      type="button"
                      onClick={() => {
                        setShowManageMembersModal(false);
                        setSelectedDeptId(null);
                        setSelectedUsers([]);
                      }}
                      className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:col-start-1 sm:text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:col-start-2 sm:text-sm"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;