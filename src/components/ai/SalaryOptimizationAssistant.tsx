import React, { useState, useEffect } from 'react';
import { analyzeSalaryOptimization, SalaryOptimization } from '../../lib/aiUtils';
import { getDocs, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { TrendingUp, TrendingDown, Minus, DollarSign, Brain, Target, AlertTriangle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
}

const SalaryOptimizationAssistant: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [analysis, setAnalysis] = useState<SalaryOptimization | null>(null);
  const [isLoading, setIsLoading] = useState(false);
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
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to fetch employees');
    }
  };

  const handleAnalyze = async () => {
    if (!selectedEmployee) {
      toast.error('Please select an employee');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeSalaryOptimization(selectedEmployee);
      setAnalysis(result);
      toast.success('Salary analysis completed!');
    } catch (error) {
      console.error('Error analyzing salary:', error);
      toast.error('Failed to analyze salary optimization');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRecommendationIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'increase':
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      case 'decrease':
        return <TrendingDown className="w-5 h-5 text-red-600" />;
      default:
        return <Minus className="w-5 h-5 text-gray-600" />;
    }
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'increase':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'decrease':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              AI Salary Optimization Assistant
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Analyze employee performance and get AI-powered salary recommendations
            </p>
          </div>
        </div>

        {/* Employee Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Employee
          </label>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">Choose an employee...</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} - {emp.department}
              </option>
            ))}
          </select>
        </div>

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={!selectedEmployee || isAnalyzing}
          className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            !selectedEmployee || isAnalyzing
              ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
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
              Analyze Salary Optimization
            </>
          )}
        </button>
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Target className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Analysis Results for {analysis.name}
            </h2>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Salary</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                ₹{analysis.currentSalary.toLocaleString()}
              </p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Market Average</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                ₹{analysis.marketAverage.toLocaleString()}
              </p>
            </div>

            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-5 h-5 text-purple-600" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Performance Score</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {analysis.performanceScore}%
              </p>
            </div>

            <div className={`rounded-lg p-4 ${getRecommendationColor(analysis.recommendation)}`}>
              <div className="flex items-center gap-2 mb-2">
                {getRecommendationIcon(analysis.recommendation)}
                <span className="text-sm font-medium">AI Recommendation</span>
              </div>
              <p className="text-2xl font-bold capitalize">
                {analysis.recommendation}
              </p>
            </div>
          </div>

          {/* Recommendation Details */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Brain className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                AI Recommendation Details
              </h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Reasoning:</h4>
                <p className="text-gray-600 dark:text-gray-400">{analysis.reasoning}</p>
              </div>

              {analysis.recommendation !== 'maintain' && (
                <div>
                  <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Suggested Amount:</h4>
                  <p className="text-2xl font-bold text-gray-800 dark:text-white">
                    ₹{analysis.suggestedAmount.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {analysis.recommendation === 'increase' ? '+' : '-'}
                    ₹{(Math.abs(analysis.suggestedAmount - analysis.currentSalary)).toLocaleString()} 
                    ({Math.abs(((analysis.suggestedAmount - analysis.currentSalary) / analysis.currentSalary) * 100).toFixed(1)}%)
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Key Factors:</h4>
                <ul className="space-y-1">
                  {analysis.factors.map((factor, index) => (
                    <li key={index} className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      {factor}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Apply Recommendation
            </button>
            <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <Target className="w-5 h-5" />
              Generate Report
            </button>
            <button className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Schedule Review
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalaryOptimizationAssistant; 