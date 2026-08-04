'use client';

import { useCallback, useMemo, useState } from 'react';
import { FarmDraft, FarmErrors, PersonDraft, PersonErrors } from './farmer-form.model';
import {
  buildCreateFarmerPayload,
  createFarmDraft,
  createPersonDraft,
  hasErrors,
  validateFarm,
  validatePerson,
} from './farmer-form.logic';

export const WIZARD_STEPS = ['Personal', 'Farms', 'Household', 'Review'] as const;
export type WizardStep = number; // index into WIZARD_STEPS

/**
 * The create-farmer form as a small state machine: person + a list of farm drafts, a current step,
 * and per-step validation gating forward navigation. Deliberately holds NO data-fetching — the
 * component owns the mutation and calls `buildPayload()`. That keeps this hook pure enough to test
 * and reuse, and keeps re-renders cheap: field updates use functional setState and the per-item
 * callbacks are stable, so a memoized farm row only re-renders when its own draft changes.
 */
export function useAddFarmerForm() {
  const [person, setPerson] = useState<PersonDraft>(createPersonDraft);
  const [farms, setFarms] = useState<FarmDraft[]>(() => [createFarmDraft()]);
  const [step, setStep] = useState<WizardStep>(0);
  const [personErrors, setPersonErrors] = useState<PersonErrors>({});
  const [farmErrors, setFarmErrors] = useState<Record<string, FarmErrors>>({});

  const updatePerson = useCallback(<K extends keyof PersonDraft>(key: K, value: PersonDraft[K]) => {
    setPerson((prev) => ({ ...prev, [key]: value }));
    setPersonErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const updateFarm = useCallback((farmUid: string, patch: Partial<FarmDraft>) => {
    setFarms((prev) => prev.map((f) => (f.uid === farmUid ? { ...f, ...patch } : f)));
    setFarmErrors((prev) => {
      const current = prev[farmUid];
      if (!current) return prev;
      const cleared = { ...current };
      (Object.keys(patch) as (keyof FarmErrors)[]).forEach((k) => delete cleared[k]);
      return { ...prev, [farmUid]: cleared };
    });
  }, []);

  const toggleCrop = useCallback((farmUid: string, crop: string) => {
    setFarms((prev) => prev.map((f) => {
      if (f.uid !== farmUid) return f;
      const currentCrops = Array.isArray(f.crops) ? f.crops : (f.crops ? [f.crops as any] : []);
      const crops = currentCrops.includes(crop) ? currentCrops.filter((c) => c !== crop) : [...currentCrops, crop];
      return { ...f, crops };
    }));
    setFarmErrors((prev) => (prev[farmUid]?.crops ? { ...prev, [farmUid]: { ...prev[farmUid], crops: undefined } } : prev));
  }, []);

  const addFarm = useCallback(() => {
    setFarms((prev) => [...prev, createFarmDraft()]);
  }, []);

  const removeFarm = useCallback((farmUid: string) => {
    setFarms((prev) => (prev.length > 1 ? prev.filter((f) => f.uid !== farmUid) : prev));
    setFarmErrors((prev) => {
      const { [farmUid]: _removed, ...rest } = prev;
      return rest;
    });
  }, []);

  /** Validate a step, write its errors, and report whether it passed. */
  const validateStep = useCallback(
    (target: WizardStep): boolean => {
      if (target === 0) {
        const errs = validatePerson(person);
        setPersonErrors(errs);
        return !hasErrors(errs);
      }
      if (target === 1) {
        const byUid: Record<string, FarmErrors> = {};
        farms.forEach((f) => {
          const e = validateFarm(f);
          if (hasErrors(e)) byUid[f.uid] = e;
        });
        setFarmErrors(byUid);
        return Object.keys(byUid).length === 0;
      }
      return true; // Household step has no required fields; Review re-checks 0 & 1.
    },
    [person, farms],
  );

  const next = useCallback(() => {
    setStep((s) => (validateStep(s) ? Math.min(s + 1, WIZARD_STEPS.length - 1) : s));
  }, [validateStep]);

  const back = useCallback(() => setStep((s) => Math.max(s - 1, 0)), []);

  /** Free backward navigation via the stepper; forward only through validated `next()`. */
  const goToStep = useCallback((target: WizardStep) => {
    setStep((s) => (target < s ? target : s));
  }, []);

  const validateAll = useCallback((): boolean => {
    const okPerson = validateStep(0);
    const okFarms = validateStep(1);
    if (!okPerson) setStep(0);
    else if (!okFarms) setStep(1);
    return okPerson && okFarms;
  }, [validateStep]);

  const buildPayload = useCallback(() => buildCreateFarmerPayload(person, farms), [person, farms]);

  const reset = useCallback(() => {
    setPerson(createPersonDraft());
    setFarms([createFarmDraft()]);
    setStep(0);
    setPersonErrors({});
    setFarmErrors({});
  }, []);

  const isLastStep = step === WIZARD_STEPS.length - 1;

  return useMemo(
    () => ({
      person, farms, step, personErrors, farmErrors, isLastStep,
      updatePerson, updateFarm, toggleCrop, addFarm, removeFarm,
      next, back, goToStep, validateAll, buildPayload, reset, setPerson,
    }),
    [
      person, farms, step, personErrors, farmErrors, isLastStep,
      updatePerson, updateFarm, toggleCrop, addFarm, removeFarm,
      next, back, goToStep, validateAll, buildPayload, reset,
    ],
  );
}
