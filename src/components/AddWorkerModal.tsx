'use client';

import { useState } from 'react';
import { UserModal } from '@/app/dashboard/users/components/UserModal';
import { useCreateUserMutation, useRolesQuery } from '@/lib/queries/dashboard/dashboard';

interface AddWorkerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  regions: any[];
}

export default function AddWorkerModal({
  isOpen,
  onClose,
  onSuccess,
}: AddWorkerModalProps) {
  const createUserMutation = useCreateUserMutation();
  const { data: roles = [] } = useRolesQuery();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    roles: ['EXTENSION_WORKER'],
    profileData: {
      regionId: '',
      specialtyIds: [],
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUserMutation.mutateAsync(formData);
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to create extension worker:', error);
      alert(`Failed to create worker: ${error.message || 'Error occurred'}`);
    }
  };

  return (
    <UserModal
      isOpen={isOpen}
      onClose={onClose}
      editingUser={null}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      roles={roles.length > 0 ? roles : [{ id: '1', name: 'EXTENSION_WORKER', description: 'Agricultural Extension Worker' }]}
      isPending={createUserMutation.isPending}
      hideRoleSelection={true}
    />
  );
}
