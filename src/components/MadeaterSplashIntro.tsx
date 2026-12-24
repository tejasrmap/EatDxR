import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { triggerHaptic } from "../services/nativeService";

interface MadeaterSplashIntroProps {
  onComplete?: () => void;
  duration?: number;
}

export function MadeaterSplashIntro({ onComplete, duration = 1100 }: MadeaterSplashIntroProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      triggerHaptic();
      setIsVisible(false);
    }, duration);
    const completion = setTimeout(() => onComplete?.(), duration + 300);
    return () => { clearTimeout(timer); clearTimeout(completion); };
  }, [duration, onComplete]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="me-splash fixed inset-0 z-[99999] flex items-center justify-center select-none pointer-events-auto"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          role="status" aria-label="Loading Madeater"
        >
          <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} className="font-display font-bold text-4xl sm:text-5xl tracking-tight uppercase">
            <span className="me-splash-name">madeater</span><span className="me-splash-dot">.</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
