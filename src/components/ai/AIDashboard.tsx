import React, { useState } from 'react';
import { Brain, TrendingUp, Calendar, Users, Target, Heart, Clock, Zap, BarChart3, Settings, ArrowRight, AlertTriangle } from 'lucide-react';
import SalaryOptimizationAssistant from './SalaryOptimizationAssistant';
import AttendancePatternAnalyzer from './AttendancePatternAnalyzer';
import PerformancePredictor from './PerformancePredictor';
import WorkloadBalancer from './WorkloadBalancer';
import EmployeeEngagementAnalyzer from './EmployeeEngagementAnalyzer';
import SmartSchedulingAssistant from './SmartSchedulingAssistant';
import SentimentAnalyzer from './SentimentAnalyzer';
import CareerPathPredictor from './CareerPathPredictor';
import RetentionRiskAnalyzer from './RetentionRiskAnalyzer';

type AIFeature = 
  | 'dashboard'
  | 'salary-optimization'
  | 'attendance-analysis'
  | 'performance-prediction'
  | 'workload-balance'
  | 'engagement-analysis'
  | 'smart-scheduling'
  | 'sentiment-analysis'
  | 'career-path-prediction'
  | 'retention-risk-analysis';

const AIDashboard: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<AIFeature>('dashboard');

  const aiFeatures = [
    {
      id: 'salary-optimization' as AIFeature,
      title: 'Salary Optimization',
      description: 'AI-powered salary recommendations based on performance',
      icon: TrendingUp,
      color: 'from-green-500 to-blue-600',
      bgColor: 'from-green-50 to-blue-100',
      stats: 'Optimize compensation'
    },
    {
      id: 'attendance-analysis' as AIFeature,
      title: 'Attendance Analysis',
      description: 'Analyze attendance patterns and identify trends',
      icon: Calendar,
      color: 'from-purple-500 to-pink-600',
      bgColor: 'from-purple-50 to-pink-100',
      stats: 'Pattern recognition'
    },
    {
      id: 'performance-prediction' as AIFeature,
      title: 'Performance Predictor',
      description: 'Predict future performance and identify risks',
      icon: Target,
      color: 'from-orange-500 to-red-600',
      bgColor: 'from-orange-50 to-red-100',
      stats: 'Predictive analytics'
    },
    {
      id: 'workload-balance' as AIFeature,
      title: 'Workload Balancer',
      description: 'Balance workload across teams and departments',
      icon: Users,
      color: 'from-teal-500 to-cyan-600',
      bgColor: 'from-teal-50 to-cyan-100',
      stats: 'Resource optimization'
    },
    {
      id: 'engagement-analysis' as AIFeature,
      title: 'Engagement Analyzer',
      description: 'Analyze employee engagement and satisfaction',
      icon: Heart,
      color: 'from-pink-500 to-rose-600',
      bgColor: 'from-pink-50 to-rose-100',
      stats: 'Engagement metrics'
    },
    {
      id: 'smart-scheduling' as AIFeature,
      title: 'Smart Scheduling',
      description: 'Intelligent shift scheduling and planning',
      icon: Clock,
      color: 'from-indigo-500 to-blue-600',
      bgColor: 'from-indigo-50 to-blue-100',
      stats: 'Optimal scheduling'
    },
    {
      id: 'sentiment-analysis' as AIFeature,
      title: 'Sentiment Analyzer',
      description: 'Analyze employee sentiment and satisfaction',
      icon: Heart,
      color: 'from-pink-500 to-purple-600',
      bgColor: 'from-pink-50 to-purple-100',
      stats: 'Mood analysis'
    },
    {
      id: 'career-path-prediction' as AIFeature,
      title: 'Career Path Predictor',
      description: 'Predict career progression and development paths',
      icon: TrendingUp,
      color: 'from-blue-500 to-indigo-600',
      bgColor: 'from-blue-50 to-indigo-100',
      stats: 'Career planning'
    },
    {
      id: 'retention-risk-analysis' as AIFeature,
      title: 'Retention Risk Analyzer',
      description: 'Identify employees at risk of leaving',
      icon: AlertTriangle,
      color: 'from-red-500 to-orange-600',
      bgColor: 'from-red-50 to-orange-100',
      stats: 'Risk mitigation'
    }
  ];

  const renderActiveFeature = () => {
    switch (activeFeature) {
      case 'salary-optimization':
        return <SalaryOptimizationAssistant />;
      case 'attendance-analysis':
        return <AttendancePatternAnalyzer />;
      case 'performance-prediction':
        return <PerformancePredictor />;
      case 'workload-balance':
        return <WorkloadBalancer />;
      case 'engagement-analysis':
        return <EmployeeEngagementAnalyzer />;
      case 'smart-scheduling':
        return <SmartSchedulingAssistant />;
      case 'sentiment-analysis':
        return <SentimentAnalyzer />;
      case 'career-path-prediction':
        return <CareerPathPredictor />;
      case 'retention-risk-analysis':
        return <RetentionRiskAnalyzer />;
      default:
        return (
          <div className="max-w-6xl mx-auto p-6">
            {/* Welcome Section */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 mb-8">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full mb-6">
                  <Brain className="w-10 h-10 text-white" />
                </div>
                <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-4">
                  AI-Powered HR Analytics
                </h1>
                <p className="text-xl text-gray-600 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
                  Leverage artificial intelligence to optimize your HR operations, predict performance, 
                  and make data-driven decisions for better employee management.
                </p>
                <div className="flex items-center justify-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>Real-time Analysis</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-blue-500" />
                    <span>Predictive Insights</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-green-500" />
                    <span>Smart Automation</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {aiFeatures.map((feature) => (
                <div
                  key={feature.id}
                  onClick={() => setActiveFeature(feature.id)}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 cursor-pointer transition-all duration-300 hover:shadow-2xl hover:scale-105 group"
                >
                  <div className={`inline-flex items-center justify-center w-12 h-12 bg-gradient-to-r ${feature.color} rounded-lg mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2 group-hover:text-blue-600 transition-colors duration-300">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">
                    {feature.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {feature.stats}
                    </span>
                    <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all duration-300" />
                  </div>
                </div>
              ))}
            </div>

            {/* AI Stats Overview */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 mt-8">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-3">
                <Brain className="w-6 h-6 text-blue-600" />
                AI Analytics Overview
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">9</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">AI Tools Available</div>
            </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600 mb-2">24/7</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Real-time Analysis</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600 mb-2">95%</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Accuracy Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600 mb-2">100%</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Data Privacy</div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 mt-8">
              <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">
                Quick Actions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveFeature('salary-optimization')}
                  className="bg-white dark:bg-gray-700 rounded-lg p-4 text-left hover:shadow-lg transition-all duration-300"
                >
                  <TrendingUp className="w-6 h-6 text-green-600 mb-2" />
                  <h4 className="font-semibold text-gray-800 dark:text-white">Optimize Salaries</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Get AI recommendations for salary adjustments</p>
                </button>
                <button
                  onClick={() => setActiveFeature('performance-prediction')}
                  className="bg-white dark:bg-gray-700 rounded-lg p-4 text-left hover:shadow-lg transition-all duration-300"
                >
                  <Target className="w-6 h-6 text-orange-600 mb-2" />
                  <h4 className="font-semibold text-gray-800 dark:text-white">Predict Performance</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Forecast employee performance trends</p>
                </button>
                <button
                  onClick={() => setActiveFeature('smart-scheduling')}
                  className="bg-white dark:bg-gray-700 rounded-lg p-4 text-left hover:shadow-lg transition-all duration-300"
                >
                  <Clock className="w-6 h-6 text-indigo-600 mb-2" />
                  <h4 className="font-semibold text-gray-800 dark:text-white">Smart Scheduling</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Generate optimal shift schedules</p>
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      {/* Navigation Header */}
      {activeFeature !== 'dashboard' && (
        <div className="bg-white dark:bg-gray-800 shadow-lg border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setActiveFeature('dashboard')}
                  className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-300"
                >
                  <Brain className="w-5 h-5" />
                  <span className="font-medium">AI Dashboard</span>
                </button>
                <span className="text-gray-400">/</span>
                <span className="font-semibold text-gray-800 dark:text-white">
                  {aiFeatures.find(f => f.id === activeFeature)?.title}
                </span>
              </div>
              <button
                onClick={() => setActiveFeature('dashboard')}
                className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors duration-300"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      {renderActiveFeature()}
    </div>
  );
};

export default AIDashboard; 