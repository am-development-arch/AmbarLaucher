import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { X, ArrowRight, ArrowLeft, Boxes, Download, ShieldCheck, Terminal, Sparkles } from 'lucide-react';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeInUp } from '../../lib/motion';

interface OnboardingModalProps {
  onClose: () => void;
}

const STEP_ICONS = [Boxes, Download, ShieldCheck, Terminal];
const STEP_COLORS = [
  'text-primary',
  'text-emerald-400',
  'text-sky-400',
  'text-violet-400',
];
const STEP_BG = [
  'bg-primary/15 border-primary/30',
  'bg-emerald-500/15 border-emerald-500/30',
  'bg-sky-500/15 border-sky-500/30',
  'bg-violet-500/15 border-violet-500/30',
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onClose }) => {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = 4;

  const steps = [
    { title: t('onboarding.step1_title'), desc: t('onboarding.step1_desc') },
    { title: t('onboarding.step2_title'), desc: t('onboarding.step2_desc') },
    { title: t('onboarding.step3_title'), desc: t('onboarding.step3_desc') },
    { title: t('onboarding.step4_title'), desc: t('onboarding.step4_desc') },
  ];

  const isLast = currentStep === totalSteps - 1;
  const Icon = STEP_ICONS[currentStep];

  return (
    <div className="overlay-backdrop">
      <motion.div
        className="modal-panel w-full max-w-md rounded-3xl p-0 relative overflow-hidden"
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* Header with gradient accent */}
        <div className="relative px-6 pt-6 pb-5 border-b border-border-subtle">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-hover transition-colors"
          >
            <X {...iconProps('sm')} className={iconClass('sm')} />
          </button>

          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-content-primary">{t('onboarding.title')}</h2>
          </div>
          <p className="text-xs text-content-muted">{t('onboarding.subtitle')}</p>
        </div>

        {/* Step Content with AnimatePresence */}
        <div className="px-6 py-8 min-h-[180px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="flex items-start gap-5 w-full"
            >
              {/* Step Icon */}
              <div className={`shrink-0 w-14 h-14 rounded-2xl border flex items-center justify-center ${STEP_BG[currentStep]}`}>
                <Icon className={`w-7 h-7 ${STEP_COLORS[currentStep]}`} />
              </div>

              {/* Step Text */}
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-content-primary mb-2">
                  {steps[currentStep].title}
                </h3>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {steps[currentStep].desc}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer: Dots + Navigation */}
        <div className="px-6 pb-5 flex items-center justify-between">
          {/* Step Dots */}
          <div className="flex items-center gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentStep(i)}
                className={`transition-all duration-200 rounded-full ${
                  i === currentStep
                    ? 'w-6 h-2 bg-primary'
                    : 'w-2 h-2 bg-border-strong hover:bg-content-muted'
                }`}
              />
            ))}
            <span className="text-[10px] text-content-muted font-mono ml-2">
              {currentStep + 1} {t('onboarding.page_of')} {totalSteps}
            </span>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                onClick={() => setCurrentStep(currentStep - 1)}
                className="px-3 py-2 text-content-muted hover:text-content-primary text-xs font-bold transition-colors flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('onboarding.prev')}
              </button>
            )}

            {!isLast ? (
              <button
                onClick={() => setCurrentStep(currentStep + 1)}
                className="btn-primary text-xs px-4 py-2 h-auto"
              >
                {t('onboarding.next')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-5 py-2 bg-game-success hover:bg-game-success/90 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-card transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t('onboarding.got_it')}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
