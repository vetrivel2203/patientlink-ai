import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Scene01Problem } from '../../scenes/Scene01Problem';
import { Scene02BloomFilters } from '../../scenes/Scene02BloomFilters';
import { Scene03DifferentialPrivacy } from '../../scenes/Scene03DifferentialPrivacy';
import { Scene04LSHBlocking } from '../../scenes/Scene04LSHBlocking';
import { Scene05Classification } from '../../scenes/Scene05Classification';
import { Scene06Shap } from '../../scenes/Scene06Shap';
import { Scene07HumanReview } from '../../scenes/Scene07HumanReview';
import { Scene08Analytics } from '../../scenes/Scene08Analytics';

const SCENE_COMPONENTS = {
  1: Scene01Problem,
  2: Scene02BloomFilters,
  3: Scene03DifferentialPrivacy,
  4: Scene04LSHBlocking,
  5: Scene05Classification,
  6: Scene06Shap,
  7: Scene07HumanReview,
  8: Scene08Analytics,
};

export function SceneRenderer({ sceneId, isDemoPaused }) {
  const ActiveScene = SCENE_COMPONENTS[sceneId] || Scene01Problem;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={sceneId}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25 }}
      >
        <ActiveScene isDemoPaused={isDemoPaused} />
      </motion.div>
    </AnimatePresence>
  );
}
