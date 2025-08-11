import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

// Parse time like "11:20:28 AM" → Date object
const parseTimeToDate = (timeStr: string): Date => {
  const [time, modifier] = timeStr.split(" ");
  let [hours, minutes, seconds] = time.split(":").map(Number);

  if (modifier === "PM" && hours < 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;

  return new Date(1970, 0, 1, hours, minutes, seconds);
};

// Calculate working days in a month (excluding weekends)
export const calculateWorkingDays = (year: number, month: number): number => {
  const daysInMonth = new Date(year, month, 0).getDate();
  let workingDays = 0;
  
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    // Exclude Sundays (0) and Saturdays (6)
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workingDays++;
    }
  }
  
  return workingDays;
};

// Check if a date is a working day
export const isWorkingDay = (date: string): boolean => {
  const [year, month, day] = date.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dayOfWeek = dateObj.getDay();
  return dayOfWeek !== 0 && dayOfWeek !== 6; // Exclude Sundays and Saturdays
};

// Total worked time in seconds
const calculateTotalSeconds = (
  sessions: { login: string; logout: string }[],
  includeCurrent = false
): number => {
  let totalSec = 0;

  for (let { login, logout } of sessions) {
    if (!login || (!logout && !includeCurrent)) continue;

    try {
      const loginDate = parseTimeToDate(login);
      const logoutDate = logout
        ? parseTimeToDate(logout)
        : parseTimeToDate(new Date().toLocaleTimeString());

      let diff = (logoutDate.getTime() - loginDate.getTime()) / 1000;
      if (diff < 0) diff += 86400;

      totalSec += diff;
    } catch (err) {
      console.error("⛔ Time parse error", err);
    }
  }

  return totalSec;
};

// Format seconds to "Xh Ym Zs"
const formatTime = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hrs}h ${mins}m ${secs}s`;
};

// Determine status by total seconds
const getDayStatus = (seconds: number): "Present" | "Half Day" | "Absent" => {
  const hours = seconds / 3600;
  if (hours >= 9) return "Present";
  if (hours >= 4.5) return "Half Day";
  return "Absent";
};

// ✅ Main Function to Generate Monthly Summary
export const generateMonthlySummary = async (
  userId: string,
  yearMonth: string
) => {
  console.log(
    `⚙️ Generating monthly summary for: ${userId}, month: ${yearMonth}`
  );

  const [year, month] = yearMonth.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const totalWorkingDays = calculateWorkingDays(year, month);

  let presentDays = 0,
    halfDays = 0,
    absentDays = 0,
    totalSeconds = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${yearMonth}-${String(d).padStart(2, "0")}`;
    const ref = doc(db, "attendance", `${userId}_${date}`);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      continue;
    }

    const data = snap.data();
    const sessions = data.sessions || [];

    const daySeconds = calculateTotalSeconds(sessions);
    const status = getDayStatus(daySeconds);

    if (status === "Present") presentDays++;
    else if (status === "Half Day") halfDays++;
    else absentDays++;

    totalSeconds += daySeconds;
  }

  // Calculate leaves based on working days
  const leavesTaken = Math.min(absentDays, 1); // Only 1 paid leave per month
  const lopDays = Math.max(0, absentDays - 1); // All other absences are LOP
  
  // Calculate carry forward: if no leaves taken, carry forward 1 paid leave
  const carryForwardLeaves = leavesTaken === 0 ? 1 : 0;

  const totalHours = formatTime(totalSeconds);

  const summary = {
    userId,
    month: yearMonth,
    presentDays,
    halfDays,
    absentDays,
    leavesTaken,
    lopDays, // New field for Loss of Pay days
    extraLeaves: lopDays, // Keep for backward compatibility
    carryForwardLeaves,
    totalWorkingDays,
    totalHours,
  };

  console.log("📤 Writing to Firestore:", summary);

  await setDoc(doc(db, "attendanceSummary", `${userId}_${yearMonth}`), summary);
};
