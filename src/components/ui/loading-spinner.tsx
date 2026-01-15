import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  text?: string;
}

export const LoadingSpinner = ({ size = 'md', className, text }: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: { container: 'w-16 h-16', bolt: 'w-8 h-8' },
    md: { container: 'w-24 h-24', bolt: 'w-12 h-12' },
    lg: { container: 'w-32 h-32', bolt: 'w-16 h-16' },
    xl: { container: 'w-40 h-40', bolt: 'w-20 h-20' }
  };

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4", className)}>
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes lightning-flash {
            0%, 100% {
              opacity: 1;
              filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.8));
            }
            50% {
              opacity: 0.7;
              filter: drop-shadow(0 0 12px rgba(147, 51, 234, 0.6));
            }
          }
          .lightning-bolt {
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite, 
                       lightning-flash 1.5s ease-in-out infinite;
          }
        `
      }} />
      
      <div className="relative">
        {/* Animated lightning bolt with glow effect */}
        <div className={cn(
          sizeClasses[size].container,
          "relative flex items-center justify-center"
        )}>
          {/* Outer glow ring */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 opacity-30 blur-md animate-pulse" />
          
          {/* Rotating ring */}
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 border-r-purple-500 animate-spin" style={{ animationDuration: '1.5s' }} />
          
          {/* Lightning bolt icon */}
          <svg 
            className={cn(
              sizeClasses[size].bolt,
              "text-blue-600 drop-shadow-lg relative z-10 lightning-bolt"
            )}
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
          </svg>
        </div>
      </div>
      
      {text && (
        <p className="text-sm font-medium text-gray-600 animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

// Skeleton loader for content
export const SkeletonLoader = () => {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Header skeleton */}
      <div className="h-8 bg-gray-200 rounded w-3/4" />
      
      {/* Cards skeleton */}
      {[1, 2, 3].map((i) => (
        <div key={i} className="border rounded-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-2 flex-1">
              <div className="h-6 bg-gray-200 rounded w-2/3" />
              <div className="h-4 bg-gray-100 rounded w-1/2" />
            </div>
            <div className="flex gap-2">
              <div className="w-8 h-8 bg-gray-200 rounded" />
              <div className="w-8 h-8 bg-gray-200 rounded" />
              <div className="w-8 h-8 bg-gray-200 rounded" />
            </div>
          </div>
          <div className="h-4 bg-gray-100 rounded w-full" />
          <div className="h-4 bg-gray-100 rounded w-5/6" />
        </div>
      ))}
    </div>
  );
};

// Full page loading overlay
export const PageLoader = ({ text = "Загрузка..." }: { text?: string }) => {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-6 border border-gray-100">
        {/* Animated logo or icon */}
        <div className="relative">
          <div className="w-20 h-20 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg 
              className="w-8 h-8 text-blue-600 animate-pulse" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M13 10V3L4 14h7v7l9-11h-7z" 
              />
            </svg>
          </div>
        </div>
        
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold text-gray-800">{text}</p>
          <div className="flex gap-1 justify-center">
            <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    </div>
  );
};
