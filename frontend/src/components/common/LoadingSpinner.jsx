const LoadingSpinner = ({ fullScreen = false }) => {
  const containerClasses = `flex justify-center items-center p-4 ${
    fullScreen 
      ? 'fixed inset-0 bg-white bg-opacity-80 z-50' 
      : 'w-full h-full'
  }`;

  return (
    <div className={containerClasses}>
      <div className="inline-block relative w-20 h-20">
        <div className="absolute box-border block w-16 h-16 m-2 border-8 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <div className="absolute box-border block w-16 h-16 m-2 border-8 border-blue-600 border-t-transparent rounded-full animate-spin" style={{ animationDelay: '-0.45s' }}></div>
        <div className="absolute box-border block w-16 h-16 m-2 border-8 border-blue-600 border-t-transparent rounded-full animate-spin" style={{ animationDelay: '-0.3s' }}></div>
        <div className="absolute box-border block w-16 h-16 m-2 border-8 border-blue-600 border-t-transparent rounded-full animate-spin" style={{ animationDelay: '-0.15s' }}></div>
      </div>
    </div>
  );
};

export default LoadingSpinner;
