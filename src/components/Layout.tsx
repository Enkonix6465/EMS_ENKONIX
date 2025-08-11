import React, { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import { Sun, Moon } from "lucide-react";

import {
  LayoutDashboard,
  Users,
  Calendar,
  Briefcase,
  CheckSquare,
  Settings,
  LogOut,
  Menu,
  X,
  Book,
  MessageSquareTextIcon,
  Bell,
  Landmark,
  FileWarning,
  FileText,
  BarChart2,
  Brain,
} from "lucide-react";
import {
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "../lib/firebase";

function Layout() {
  const { signOut, user } = useAuthStore();
  const location = useLocation();
  const { theme, setTheme } = useThemeStore();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [dashboardNotifications, setDashboardNotifications] = useState({ 
    leave: 0, 
    complaints: 0, 
    leaveList: [], 
    complaintList: [] 
  });
  const [viewedNotifications, setViewedNotifications] = useState({
    leave: new Set<string>(),
    complaints: new Set<string>(),
    system: new Set<string>()
  });

  const isActive = (path: string) => location.pathname === path;

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);
  const toggleNotifications = () => setShowNotifications(!showNotifications);

  // Mark notifications as viewed
  const markAsViewed = async (type: 'leave' | 'complaints', id: string) => {
    try {
      if (type === 'leave') {
        await updateDoc(doc(db, "leaveManage", id), { viewed: true });
      } else if (type === 'complaints') {
        await updateDoc(doc(db, "complaints", id), { viewed: true });
      }
      
      // Update local state
      setViewedNotifications(prev => ({
        ...prev,
        [type]: new Set([...prev[type], id])
      }));
    } catch (error) {
      console.error("Error marking notification as viewed:", error);
    }
  };

  // Mark all notifications as viewed
  const markAllAsViewed = async () => {
    try {
      // Mark all leave requests as viewed
      for (const leave of dashboardNotifications.leaveList) {
        await updateDoc(doc(db, "leaveManage", leave.id), { viewed: true });
      }
      
      // Mark all complaints as viewed
      for (const complaint of dashboardNotifications.complaintList) {
        await updateDoc(doc(db, "complaints", complaint.id), { viewed: true });
      }
      
      // Update local state
      const leaveIds = dashboardNotifications.leaveList.map(l => l.id);
      const complaintIds = dashboardNotifications.complaintList.map(c => c.id);
      
      setViewedNotifications(prev => ({
        ...prev,
        leave: new Set([...prev.leave, ...leaveIds]),
        complaints: new Set([...prev.complaints, ...complaintIds])
      }));
    } catch (error) {
      console.error("Error marking all notifications as viewed:", error);
    }
  };

  // Fetch notification counts for leave and complaints
  useEffect(() => {
    async function fetchDashboardNotifications() {
      try {
        // Fetch unviewed leave requests
        const leaveSnap = await getDocs(collection(db, "leaveManage"));
        const leaveList = [];
        let leaveCount = 0;
        leaveSnap.forEach(docSnap => {
          const data = docSnap.data();
          if (data.status === "pending" && !data.viewed) {
            leaveCount++;
            leaveList.push({ id: docSnap.id, name: data.name, date: data.date });
          }
        });

        // Fetch new complaints (status === 'new' or !viewed)
        const complaintSnap = await getDocs(collection(db, "complaints"));
        const complaintList = [];
        let complaintCount = 0;
        complaintSnap.forEach(docSnap => {
          const data = docSnap.data();
          if ((data.status === "new" || !data.viewed)) {
            complaintCount++;
            complaintList.push({ id: docSnap.id, subject: data.subject || "Complaint", date: data.date });
          }
        });

        setDashboardNotifications({ 
          leave: leaveCount, 
          complaints: complaintCount, 
          leaveList, 
          complaintList 
        });
      } catch (error) {
        console.error("Error fetching dashboard notifications:", error);
      }
    }

    fetchDashboardNotifications();
    // Refresh notifications every 30 seconds
    const interval = setInterval(fetchDashboardNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, "notifications"),
      where("receiverId", "==", user.uid),
      orderBy("timestamp", "desc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const newNotes: string[] = [];
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          newNotes.push(`${data.senderName || "Unknown"}: ${data.message}`);
          const sound = new Audio(
            "https://www.myinstants.com/media/sounds/bleep.mp3"
          );
          sound.play();
        }
      });
      setNotifications((prev) => [...newNotes, ...prev]);
    });
    return () => unsub();
  }, [user?.uid]);

  // Calculate unviewed notifications
  const unviewedLeaveCount = dashboardNotifications.leaveList.filter(
    leave => !viewedNotifications.leave.has(leave.id)
  ).length;
  
  const unviewedComplaintCount = dashboardNotifications.complaintList.filter(
    complaint => !viewedNotifications.complaints.has(complaint.id)
  ).length;
  
  const unviewedSystemCount = notifications.filter(
    (_, index) => !viewedNotifications.system.has(index.toString())
  ).length;
  
  const totalUnviewedNotifications = unviewedLeaveCount + unviewedComplaintCount + unviewedSystemCount;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Mobile menu button */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 left-4 z-50 p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-lg md:hidden transition-all duration-300 hover:scale-105 hover:shadow-xl border border-gray-200 dark:border-gray-600"
      >
        {isSidebarOpen ? (
          <X className="h-6 w-6 text-gray-800 dark:text-gray-300" />
        ) : (
          <Menu className="h-6 w-6 text-gray-800 dark:text-gray-300" />
        )}
      </button>

      {/* Sidebar */}
      <aside
        className={`${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 fixed md:static inset-y-0 left-0 z-40 w-72 bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border-r border-gray-200/50 dark:border-gray-700/50 transition-all duration-500 ease-in-out flex flex-col shadow-xl`}
      >
        {/* Header */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-gray-200/50 dark:border-gray-700/50 relative bg-gradient-to-r from-blue-500 to-purple-600">
          {/* Logo + scrolling text */}
          <div className="flex items-center gap-4 overflow-hidden w-full">
            <img
              src="/logo.jpg"
              alt="Logo"
              className="h-12 w-12 rounded-xl object-cover shadow-lg border-2 border-white/20 hover:rotate-6 transition-transform duration-300"
            />
            <div className="overflow-hidden whitespace-nowrap">
              <div className="animate-marquee text-white font-bold text-lg">
                ENKONIX
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button onClick={toggleNotifications} className="relative p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors duration-300">
              <Bell className="h-5 w-5 text-white" />
              {totalUnviewedNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 animate-ping"></span>
              )}
            </button>

            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors duration-300"
              title={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
            >
              {theme === "light" ? (
                <Moon className="h-5 w-5 text-white" />
              ) : (
                <Sun className="h-5 w-5 text-yellow-300" />
              )}
            </button>
          </div>
        </div>

        {/* Notifications */}
        {showNotifications && (
          <div className="bg-white/95 dark:bg-gray-700/95 backdrop-blur-sm text-sm max-h-96 overflow-y-auto px-4 py-3 border-b border-gray-200/50 dark:border-gray-600/50 animate-fadeIn shadow-lg">
            {totalUnviewedNotifications === 0 ? (
              <div className="text-gray-500 dark:text-gray-400 text-center py-4">
                No new notifications
              </div>
            ) : (
              <div className="space-y-4">
                {/* Mark All as Viewed Button */}
                {totalUnviewedNotifications > 0 && (
                  <div className="pb-2 border-b border-gray-200 dark:border-gray-600">
                    <button
                      onClick={markAllAsViewed}
                      className="w-full text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                    >
                      Mark all as viewed
                    </button>
                  </div>
                )}

                {/* Leave Requests */}
                {unviewedLeaveCount > 0 && (
                  <div>
                    <h4 className="font-semibold text-blue-600 dark:text-blue-400 mb-2 flex items-center gap-2">
                      <Book className="h-4 w-4" />
                      Leave Requests ({unviewedLeaveCount})
                    </h4>
                    <div className="space-y-2">
                      {dashboardNotifications.leaveList
                        .filter(leave => !viewedNotifications.leave.has(leave.id))
                        .map((lr, index) => (
                        <div 
                          key={lr.id} 
                          className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/50 cursor-pointer transition-colors duration-200"
                          onClick={() => markAsViewed('leave', lr.id)}
                        >
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            {lr.name} - {lr.date}
                          </div>
                          <div className="text-xs text-blue-500 dark:text-blue-400 mt-1">
                            Click to mark as viewed
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Complaints */}
                {unviewedComplaintCount > 0 && (
                  <div>
                    <h4 className="font-semibold text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                      <FileWarning className="h-4 w-4" />
                      Complaints ({unviewedComplaintCount})
                    </h4>
                    <div className="space-y-2">
                      {dashboardNotifications.complaintList
                        .filter(complaint => !viewedNotifications.complaints.has(complaint.id))
                        .map((c, index) => (
                        <div 
                          key={c.id} 
                          className="p-2 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-600 hover:bg-red-100 dark:hover:bg-red-800/50 cursor-pointer transition-colors duration-200"
                          onClick={() => markAsViewed('complaints', c.id)}
                        >
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            {c.subject} - {c.date}
                          </div>
                          <div className="text-xs text-red-500 dark:text-red-400 mt-1">
                            Click to mark as viewed
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* System Notifications */}
                {unviewedSystemCount > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      System Notifications ({unviewedSystemCount})
                    </h4>
                    <div className="space-y-2">
                      {notifications
                        .filter((_, index) => !viewedNotifications.system.has(index.toString()))
                        .map((note, i) => (
              <div
                key={i}
                          className="p-2 bg-gray-50 dark:bg-gray-600 rounded-lg border border-gray-200 dark:border-gray-500 hover:bg-gray-100 dark:hover:bg-gray-500 cursor-pointer transition-colors duration-200"
                          onClick={() => setViewedNotifications(prev => ({
                            ...prev,
                            system: new Set([...prev.system, i.toString()])
                          }))}
                        >
                          <div className="text-xs text-gray-600 dark:text-gray-300">{note}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Click to mark as viewed
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-auto px-4 py-6 space-y-2">
          {[
            { path: "/", icon: LayoutDashboard, label: "Dashboard" },
            { path: "/org-chart", icon: Users, label: "Org Chart" },
            {
              path: "/WorkLocationAssignment",
              icon: Landmark,
              label: "WorkLocation",
            },
            { path: "ShiftAssign", icon: Briefcase, label: "Shift Assign" },
            { path: "/SalaryForm", icon: Book, label: "Salary Form" },
            {
              path: "/GeneratePayslip",
              icon: CheckSquare,
              label: "GeneratePayslip",
            },
          
            { path: "/attendance", icon: CheckSquare, label: "Attendance" },
            { path: "/ManageEmployes", icon: Users, label: "Manage Employees" },
            {
              path: "/LeaveApprovalPage",
              icon: Book,
              label: "Leave Approvals",
            },
            {
              path: "/ChatMeetingPage",
              icon: MessageSquareTextIcon,
              label: "Chat & Meeting Room",
            },
            { path: "/OfficeIPConfig", icon: CheckSquare, label: "Office IPs" },
            { path: "/CheckDevice", icon: CheckSquare, label: "Check Device" },
            { path: "/Chatbot", icon: MessageSquareTextIcon, label: "Chatbot" },
            { path: "/complaint-management", icon: FileWarning, label: "Complaints" },
            { path: "/voting", icon: BarChart2, label: "Voting" },
            { path: "/ai-dashboard", icon: Brain, label: "AI Analytics" },
            { path: "/settings", icon: Settings, label: "Settings" },
          ].map(({ path, icon: Icon, label }) => (
            <Link
              key={path}
              to={path}
              onClick={closeSidebar}
              className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 ease-in-out transform hover:scale-[1.02] ${
                isActive(path)
                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold shadow-lg scale-[1.02]"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-gray-700 dark:hover:to-gray-600"
              }`}
            >
              <Icon className="h-5 w-5 mr-3" />
              <span className="font-medium">{label}</span>
            </Link>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-gray-200/50 dark:border-gray-700/50 px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
          <div className="flex items-center">
            <img
              src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.email}`}
              alt="Avatar"
              className="h-10 w-10 rounded-xl transition-transform duration-300 hover:scale-110 shadow-md"
            />
            <div className="ml-3 truncate">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="mt-3 flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-red-600 transition-all duration-300 hover:translate-x-1 font-medium"
          >
            <LogOut className="h-5 w-5 mr-2" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 md:p-8 max-w-full animate-fadeIn">
        <div className="max-w-7xl mx-auto">
        <Outlet />
        </div>
      </main>
    </div>
  );
}

export default Layout;
