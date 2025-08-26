import { useState, useEffect } from 'react';

export function useCountdown(seconds: number, onComplete: () => void) {
  const [countdown, setCountdown] = useState(seconds);
  const [hasCompleted, setHasCompleted] = useState(false);

  useEffect(() => {
    if (countdown <= 0 && !hasCompleted) {
      setHasCompleted(true);
      onComplete();
      return;
    }

    if (countdown > 0) {
      const timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [countdown, onComplete, hasCompleted]);

  const reset = () => {
    setCountdown(seconds);
    setHasCompleted(false);
  };

  return { countdown, reset };
}
