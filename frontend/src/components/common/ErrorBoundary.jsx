import { Component } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null,
      errorInfo: null 
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ 
      hasError: false, 
      error: null, 
      errorInfo: null 
    });    
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
          <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Oops! Something went wrong
            </h2>
            <p className="text-gray-600 mb-6">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details className="mb-6 text-left bg-gray-50 p-3 rounded text-sm overflow-auto max-h-40">
                <summary className="font-medium text-gray-700 cursor-pointer mb-2">
                  Error Details
                </summary>
                <pre className="whitespace-pre-wrap text-xs text-red-600">
                  {this.state.error.componentStack}
                </pre>
              </details>
            )}
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                as={Link}
                to="/"
                variant="primary"
                className="w-full sm:w-auto"
                onClick={this.handleReset}
              >
                Return to Home
              </Button>
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </Button>
            </div>
          </div>
        </div>
      );
    }


    return this.props.children;
  }
}

// Create a wrapper component to use hooks
const ErrorBoundaryWithRouter = (props) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Reset error state on location change
  return <ErrorBoundary key={location.pathname} {...props} />;
};

export default ErrorBoundaryWithRouter;
