import { CheckCircle } from 'lucide-react';

// Section vide
function Empty({ message }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
      <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
      <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}

export default Empty;
