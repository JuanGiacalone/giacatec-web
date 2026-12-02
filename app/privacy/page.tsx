'use client';

import { useLanguage } from '@/components/LanguageContext';
import LegalContent from '@/components/LegalContent';
import { motion } from 'motion/react';

export default function PrivacyPage() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-outfit text-4xl font-bold text-pantone-blue dark:text-white mb-8">
          {t.privacy.title}
        </h1>
        <LegalContent content={t.privacy.content} contentsLabel={t.legal.contents} />
      </motion.div>
    </div>
  );
}
