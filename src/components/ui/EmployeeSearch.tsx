import React, { useState, useEffect, useRef } from 'react';
import { Search, X, User, Mail, Hash, Building } from 'lucide-react';

interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  title: string;
  joiningDate: string;
  location: string;
  photo?: string;
}

interface EmployeeSearchProps {
  employees: Employee[];
  selectedEmployee: Employee | null;
  onEmployeeSelect: (employee: Employee | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const EmployeeSearch: React.FC<EmployeeSearchProps> = ({
  employees,
  selectedEmployee,
  onEmployeeSelect,
  placeholder = "Search employees...",
  className = "",
  disabled = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter employees based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredEmployees(employees.slice(0, 10)); // Show first 10 if no search
    } else {
      const filtered = employees.filter(emp => 
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.department.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEmployees(filtered.slice(0, 10)); // Limit to 10 results
    }
  }, [searchTerm, employees]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEmployeeSelect = (employee: Employee) => {
    onEmployeeSelect(employee);
    setSearchTerm('');
    setIsOpen(false);
  };

  const handleClear = () => {
    onEmployeeSelect(null);
    setSearchTerm('');
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    if (!disabled) {
      setIsOpen(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setIsOpen(true);
  };

  const getEmployeeDisplayName = (employee: Employee) => {
    return employee.employeeId ? `${employee.name} (${employee.employeeId})` : employee.name;
  };

  return (
    <div className={`relative z-10 ${className}`} ref={dropdownRef}>
      {/* Selected Employee Display */}
      {selectedEmployee && (
        <div className="mb-2 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {selectedEmployee.photo ? (
                <img 
                  src={selectedEmployee.photo} 
                  alt={selectedEmployee.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
              <div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {getEmployeeDisplayName(selectedEmployee)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedEmployee.email} • {selectedEmployee.department}
                </div>
              </div>
            </div>
            <button
              onClick={handleClear}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
              title="Clear selection"
            >
              <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          disabled={disabled}
          className={`
            w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 
            rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white 
            placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 
            focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 
            disabled:opacity-50 disabled:cursor-not-allowed
            ${isOpen ? 'rounded-b-none border-b-0' : ''}
          `}
        />
      </div>

             {/* Dropdown Results */}
       {isOpen && !disabled && (
         <div className="absolute z-[9999] w-full mt-0 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-b-lg shadow-lg max-h-60 overflow-y-auto">
          {filteredEmployees.length === 0 ? (
            <div className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm">
              No employees found
            </div>
          ) : (
            <div className="py-1">
              {filteredEmployees.map((employee) => (
                <button
                  key={employee.id}
                  onClick={() => handleEmployeeSelect(employee)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150 flex items-center space-x-3"
                >
                  {/* Employee Avatar */}
                  {employee.photo ? (
                    <img 
                      src={employee.photo} 
                      alt={employee.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                  
                  {/* Employee Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 dark:text-white truncate">
                      {employee.name}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center space-x-1">
                        <Mail className="w-3 h-3" />
                        <span className="truncate">{employee.email}</span>
                      </div>
                      {employee.employeeId && (
                        <div className="flex items-center space-x-1">
                          <Hash className="w-3 h-3" />
                          <span>{employee.employeeId}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-1">
                        <Building className="w-3 h-3" />
                        <span className="truncate">{employee.department}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmployeeSearch; 