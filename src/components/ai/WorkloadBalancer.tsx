import React, { useState, useEffect } from 'react';
import { analyzeWorkloadBalance, WorkloadAnalysis } from '../../lib/aiUtils';
import { getDocs, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Users, TrendingUp, TrendingDown, Target, Brain, AlertTriangle, CheckCircle, BarChart3, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
}

const WorkloadBalancer: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [analysis, setAnalysis] = useState<WorkloadAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    fetchEmployees();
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
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to fetch employees');
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const dept = selectedDepartment === 'all' ? undefined : selectedDepartment;
      const result = await analyzeWorkloadBalance(dept);
      setAnalysis(result);
      toast.success('Workload analysis completed!');
    } catch (error) {
      console.error('Error analyzing workload:', error);
      toast.error('Failed to analyze workload balance');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getWorkloadColor = (workload: number) => {
    if (workload >= 80) return 'text-green-600';
    if (workload >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getWorkloadLabel = (workload: number) => {
    if (workload >= 80) return 'Optimal';
    if (workload >= 60) return 'Moderate';
    return 'Low';
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gradient-to-br from-teal-50 to-cyan-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-gradient-to-r from-teal-500 to-cyan-600 rounded-lg">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              AI Workload Balancer
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Analyze and optimize workload distribution across teams
            </p>
          </div>
        </div>

        {/* Department Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Department
          </label>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            isAnalyzing
              ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
          }`}
        >
          {isAnalyzing ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Analyzing...
            </>
          ) : (
            <>
              <Brain className="w-5 h-5" />
              Analyze Workload Balance
            </>
          )}
        </button>
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Target className="w-6 h-6 text-teal-600" />
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Workload Analysis: {analysis.department}
            </h2>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Employees</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {analysis.totalEmployees}
              </p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Workload</span>
              </div>
              <p className={`text-2xl font-bold ${getWorkloadColor(analysis.averageWorkload)}`}>
                {analysis.averageWorkload}%
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {getWorkloadLabel(analysis.averageWorkload)}
              </p>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Overloaded</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {analysis.overloadedEmployees.length}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">employees</p>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="w-5 h-5 text-yellow-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Underutilized</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {analysis.underutilizedEmployees.length}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">employees</p>
            </div>
          </div>

          {/* Employee Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Overloaded Employees */}
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Overloaded Employees
              </h3>
              {analysis.overloadedEmployees.length > 0 ? (
                <div className="space-y-2">
                  {analysis.overloadedEmployees.map((employee, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-gray-700 rounded-lg">
                      <span className="text-gray-700 dark:text-gray-300">{employee}</span>
                      <span className="text-red-600 dark:text-red-400 text-sm font-medium">High Load</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-green-600 dark:text-green-400 text-sm">No overloaded employees found</p>
              )}
            </div>

            {/* Underutilized Employees */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-4 flex items-center gap-2">
                <TrendingDown className="w-5 h-5" />
                Underutilized Employees
              </h3>
              {analysis.underutilizedEmployees.length > 0 ? (
                <div className="space-y-2">
                  {analysis.underutilizedEmployees.map((employee, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-gray-700 rounded-lg">
                      <span className="text-gray-700 dark:text-gray-300">{employee}</span>
                      <span className="text-yellow-600 dark:text-yellow-400 text-sm font-medium">Low Load</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-green-600 dark:text-green-400 text-sm">No underutilized employees found</p>
              )}
            </div>
          </div>

          {/* Optimal Distribution */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-600" />
              Optimal Workload Distribution
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(analysis.optimalDistribution).map(([employee, adjustment]) => (
                <div key={employee} className="bg-white dark:bg-gray-700 rounded-lg p-4 shadow-sm">
                  <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">{employee}</p>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${adjustment > 0 ? 'text-green-600' : adjustment < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                      {adjustment > 0 ? '+' : ''}{adjustment}%
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {adjustment > 0 ? 'Increase needed' : adjustment < 0 ? 'Decrease needed' : 'Optimal'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-green-600" />
              AI Recommendations
            </h3>
            <div className="space-y-3">
              {analysis.recommendations.map((recommendation, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-gray-700 dark:text-gray-300">{recommendation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Workload Balance Score */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
              Workload Balance Score
            </h3>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                  <span>Balance Score</span>
                  <span>{Math.round(100 - (analysis.overloadedEmployees.length + analysis.underutilizedEmployees.length) / analysis.totalEmployees * 100)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.max(0, Math.min(100, 100 - (analysis.overloadedEmployees.length + analysis.underutilizedEmployees.length) / analysis.totalEmployees * 100))}%` 
                    }}
                  ></div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-800 dark:text-white">
                  {Math.round(100 - (analysis.overloadedEmployees.length + analysis.underutilizedEmployees.length) / analysis.totalEmployees * 100)}%
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Balanced</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <Target className="w-5 h-5" />
              Optimize Workload
            </button>
            <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Generate Report
            </button>
            <button className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <Users className="w-5 h-5" />
              Schedule Meeting
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkloadBalancer; 