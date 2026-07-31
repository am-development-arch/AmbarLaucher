import React, { useEffect } from 'react';
import { InstanceGrid } from '../components/instances/InstanceGrid';
import { useInstanceStore } from '../stores/useInstanceStore';

interface InstancesPageProps {
  onOpenAuthModal?: () => void;
}

export const InstancesPage: React.FC<InstancesPageProps> = ({ onOpenAuthModal }) => {
  const { fetchInstances } = useInstanceStore();

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  return <InstanceGrid onOpenAuthModal={onOpenAuthModal} />;
};
