'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';

type IntroScreenProps = {
  onFinish: () => void;
};

export default function IntroScreen({ onFinish }: IntroScreenProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, 1200);

    return () => window.clearTimeout(exitTimer);
  }, []);

  useEffect(() => {
    if (!isExiting) {
      return;
    }

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 300);

    return () => window.clearTimeout(finishTimer);
  }, [isExiting, onFinish]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center h-screen bg-gradient-to-br from-white/5 via-indigo-500/5 to-transparent backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{ duration: isExiting ? 0.3 : 0.35, ease: 'easeOut' }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, filter: 'drop-shadow(0 0 0px rgba(99,102,241,0.0))' }}
        animate={{
          opacity: isExiting ? 0 : 1,
          scale: isExiting ? 1.04 : 1,
          filter: isExiting
            ? 'drop-shadow(0 0 0px rgba(99,102,241,0.0))'
            : 'drop-shadow(0 0 20px rgba(99,102,241,0.42))',
        }}
        transition={{ duration: isExiting ? 0.28 : 0.5, ease: 'easeOut' }}
        className="rounded-xl border border-white/10 bg-white/5 p-4"
      >
        <Image
          src="/logo.svg"
          alt="Nextverse logo"
          width={64}
          height={64}
          className="h-16 w-16"
          priority
        />
      </motion.div>
    </motion.div>
  );
}