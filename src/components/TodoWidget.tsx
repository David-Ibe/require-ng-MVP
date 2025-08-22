import React, { useState } from 'react';
import { CheckCircle, Circle, ChevronDown, ChevronUp, ListTodo } from 'lucide-react';

interface Todo {
  id: string;
  content: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
}

const TodoWidget = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Sample todos - in a real app, these would come from props or state management
  const todos: Todo[] = [
    { id: 'ultra_compact_sendmoney', content: 'Make SendMoney form as compact as the swap interface example', status: 'completed' },
    { id: 'remove_trust_badges', content: 'Remove trust badges across entire platform for minimalistic look', status: 'completed' },
    { id: 'reduce_sendmoney_cards', content: 'Make SendMoney cards much smaller for better UX', status: 'completed' }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50 border-green-200';
      case 'in_progress': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'pending': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'cancelled': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      default: return <Circle className="h-4 w-4" />;
    }
  };

  const completedCount = todos.filter(todo => todo.status === 'completed').length;
  const totalCount = todos.length;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-xs">
      {/* Collapsed View */}
      <div 
        className={`bg-white rounded-lg shadow-lg border border-gray-200 transition-all duration-300 ${
          isExpanded ? 'mb-2' : ''
        }`}
      >
        <div 
          className="p-3 cursor-pointer flex items-center justify-between hover:bg-gray-50"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-brand-blue" />
            <span className="text-sm font-semibold text-brand-charcoal-dark">
              Tasks ({completedCount}/{totalCount})
            </span>
          </div>
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronUp className="h-4 w-4 text-gray-400" />
          )}
        </div>
      </div>

      {/* Expanded View */}
      {isExpanded && (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 max-h-80 overflow-y-auto">
          <div className="p-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-brand-charcoal-dark mb-2">Task Progress</h3>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-brand-blue h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedCount / totalCount) * 100}%` }}
              ></div>
            </div>
          </div>
          
          <div className="p-2 space-y-2">
            {todos.map((todo) => (
              <div
                key={todo.id}
                className={`p-2 rounded-lg border text-xs ${getStatusColor(todo.status)}`}
              >
                <div className="flex items-start gap-2">
                  <div className="mt-0.5">
                    {getStatusIcon(todo.status)}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${todo.status === 'completed' ? 'line-through' : ''}`}>
                      {todo.content}
                    </p>
                    <span className="text-xs opacity-75 capitalize">
                      {todo.status.replace('_', ' ')}
                    </span>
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

export default TodoWidget;
