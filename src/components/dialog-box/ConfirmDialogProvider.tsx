// ConfirmDialogProvider.tsx

'use client';

import {
  createContext,
  useContext,
  useState,
  ReactNode,
} from "react";
import ConfirmDialog from "./ConfirmDialog";

type ConfirmOptions = {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm?: () => Promise<void> | void;
};

type ConfirmContextType = {
  confirm(options: ConfirmOptions): Promise<boolean>;
};

const ConfirmContext =
  createContext<ConfirmContextType | null>(null);

export function ConfirmDialogProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] =
    useState<ConfirmOptions | null>(null);

  const [resolver, setResolver] =
    useState<((value: boolean) => void) | null>(null);

  const confirm = (options: ConfirmOptions) => {
    setOptions(options);

    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve);
    });
  };

  const handleClose = (result: boolean) => {
    resolver?.(result);
    setResolver(null);
    setOptions(null);
  };
  const handleConfirm = async () => {
    if (!options) return;

    try {
      setLoading(true);
      await options.onConfirm?.();
      resolver?.(true);
    } catch (err) {
      resolver?.(false);
    } finally {
      setLoading(false);
      setOptions(null);
      setResolver(null);
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}

      <ConfirmDialog
        open={!!options}
        title={options?.title ?? ""}
        description={options?.description ?? ""}
        confirmText={options?.confirmText}
        cancelText={options?.cancelText}
        danger={options?.danger}
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={() => handleClose(false)}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);

  if (!context) {
    throw new Error(
      "useConfirm must be used inside ConfirmDialogProvider"
    );
  }

  return context;
}