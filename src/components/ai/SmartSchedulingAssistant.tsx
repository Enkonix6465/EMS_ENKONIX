import React, { useState, useEffect } from 'react';
import { generateSmartSchedule } from '../../lib/aiUtils';
import { getDocs, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Calendar, Clock, Users, Target, Brain, AlertTriangle, CheckCircle, BarChart3, Zap, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
}

const SmartSchedulingAssistant: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [schedule, setSchedule] = useState<{
    recommendedShifts: Record<string, string>;
    coverageAnalysis: Record<string, number>;
    recommendations: string[];
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    fetchEmployees();
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    setSelectedDate(today);
  }, []);

  const fetchEmployees = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'employees'));
      const employeesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Employee));
      setEmployees(employeesList);
      
      // Extract unique departments
      const deptList = [...new Set(employeesList.map(emp => emp.department))];
      setDepartments(deptList);
      if (deptList.length > 0) {
        setSelectedDepartment(deptList[0]);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to fetch employees');
    }
  };

  const handleGenerateSchedule = async () => {
    if (!selectedDepartment || !selectedDate) {
      toast.error('Please select department and date');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateSmartSchedule(selectedDepartment, selectedDate);
      setSchedule(result);
      toast.success('Smart schedule generated!');
    } catch (error) {
      console.error('Error generating schedule:', error);
      toast.error('Failed to generate smart schedule');
    } finally {
      setIsGenerating(false);
    }
  };

  const getShiftColor = (shift: string) => {
    switch (shift) {
      case 'Morning':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'Afternoon':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'Evening':
        return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const getShiftIcon = (shift: string) => {
    switch (shift) {
      case 'Morning':
        return '🌅';
      case 'Afternoon':
        return '☀️';
      case 'Evening':
        return '🌆';
      default:
        return '⏰';
    }
  };

  const getCoverageStatus = (count: number) => {
    if (count === 0) return { status: 'No Coverage', color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20' };
    if (count === 1) return { status: 'Minimal Coverage', color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' };
    if (count >= 2) return { status: 'Good Coverage', color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' };
    return { status: 'Adequate Coverage', color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' };
  };

  const departmentEmployees = employees.filter(emp => emp.department === selectedDepartment);

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gradient-to-br from-indigo-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-lg">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              AI Smart Scheduling Assistant
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Generate intelligent shift schedules based on employee performance and availability
            </p>
          </div>
        </div>

        {/* Department and Date Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Department
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Choose department...</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        {/* Department Info */}
        {selectedDepartment && (
          <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <h3 className="font-semibold text-gray-800 dark:text-white">{selectedDepartment}</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              {departmentEmployees.length} employees available for scheduling
            </p>
          </div>
        )}

        {/* Generate Button */}
        <button
          onClick={handleGenerateSchedule}
          disabled={!selectedDepartment || !selectedDate || isGenerating}
          className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            !selectedDepartment || !selectedDate || isGenerating
              ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
          }`}
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Generating Schedule...
            </>
          ) : (
            <>
              <Brain className="w-5 h-5" />
              Generate Smart Schedule
            </>
          )}
        </button>
      </div>

      {/* Schedule Results */}
      {schedule && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Target className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Smart Schedule for {selectedDepartment} - {new Date(selectedDate).toLocaleDateString()}
            </h2>
          </div>

          {/* Coverage Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {Object.entries(schedule.coverageAnalysis).map(([shift, count]) => {
              const coverage = getCoverageStatus(count);
              return (
                <div key={shift} className={`rounded-lg p-4 ${coverage.bg}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5" />
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{shift} Shift</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800 dark:text-white mb-1">
                    {count} {count === 1 ? 'employee' : 'employees'}
                  </p>
                  <p className={`text-sm font-medium ${coverage.color}`}>
                    {coverage.status}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Recommended Shifts */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Recommended Shift Assignments
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(schedule.recommendedShifts).map(([employee, shift]) => (
                <div key={employee} className={`rounded-lg p-4 ${getShiftColor(shift)}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{getShiftIcon(shift)}</span>
                    <span className="font-medium text-gray-800 dark:text-white">{shift}</span>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300">{employee}</p>
                </div>
              ))}
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-green-600" />
              AI Scheduling Recommendations
            </h3>
            <div className="space-y-3">
              {schedule.recommendations.map((recommendation, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-gray-700 dark:text-gray-300">{recommendation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Schedule Summary */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
              Schedule Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Employees Scheduled</p>
                <p className="text-2xl font-bold text-gray-800 dark:text-white">
                  {Object.keys(schedule.recommendedShifts).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Coverage Quality</p>
                <p className="text-2xl font-bold text-gray-800 dark:text-white">
                  {Object.values(schedule.coverageAnalysis).every(count => count > 0) ? 'Good' : 'Needs Improvement'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Date</p>
                <p className="text-lg font-semibold text-gray-800 dark:text-white">
                  {new Date(selectedDate).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Department</p>
                <p className="text-lg font-semibold text-gray-800 dark:text-white">
                  {selectedDepartment}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <Calendar className="w-5 h-5" />
              Apply Schedule
            </button>
            <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Generate Report
            </button>
            <button className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <Users className="w-5 h-5" />
              Notify Employees
            </button>
          </div>
        </div>
      )}

      {/* Department Employee List */}
      {selectedDepartment && !schedule && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Available Employees in {selectedDepartment}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departmentEmployees.map((emp) => (
              <div key={emp.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      {emp.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 dark:text-white">{emp.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{emp.email}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartSchedulingAssistant; 