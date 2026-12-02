import { createContext, useCallback, useContext, useEffect, useRef, useState, type FC, type ReactNode } from "react";

/**
 * One message on screen. A persistent one is an action the user must take
 * (#472): it stays until they dismiss it, and it is a warning, not an error.
 */
export interface ErrorEntry {
  id: number;
  message: string;
  persistent: boolean;
}

export interface ErrorDispatchOptions {
  /** Kept until the user dismisses it, rather than removed after a few seconds. */
  persistent?: boolean;
}

type Dispatch = (error: string, options?: ErrorDispatchOptions) => void;
type Dismiss = (id: number) => void;

interface ErrorProviderProps {
  children: ReactNode;
}

const ErrorContext = createContext<ErrorEntry[] | null>(null);
const ErrorDispatchContext = createContext<Dispatch | null>(null);
const ErrorDismissContext = createContext<Dismiss | null>(null);

const AUTO_REMOVE_MS = 5000;

const ErrorProvider: FC<ErrorProviderProps> = ({ children }) => {
  const [errors, setErrors] = useState<ErrorEntry[]>([]);
  const nextId = useRef(0);

  // The pending removals, cleared on unmount so none fires on a provider that
  // is gone.
  const removals = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = removals.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  const dismiss: Dismiss = useCallback((id: number) => {
    setErrors((current) => current.filter((entry) => entry.id !== id));
  }, []);

  // Stable across renders: screens report a failed read from an effect that
  // depends on this dispatch, so a new function on every render made each
  // report trigger the next one. It reads the errors through the updater, never
  // from this render.
  const addError: Dispatch = useCallback(
    (error: string, options?: ErrorDispatchOptions) => {
      const persistent = options?.persistent ?? false;
      const id = nextId.current++;
      setErrors((current) => [...current, { id, message: error, persistent }]);
      if (persistent) return;

      const removal = setTimeout(() => {
        removals.current.delete(removal);
        dismiss(id);
      }, AUTO_REMOVE_MS);
      removals.current.add(removal);
    },
    [dismiss],
  );

  return (
    <ErrorContext.Provider value={errors}>
      <ErrorDismissContext.Provider value={dismiss}>
        <ErrorDispatchContext.Provider value={addError}>{children}</ErrorDispatchContext.Provider>
      </ErrorDismissContext.Provider>
    </ErrorContext.Provider>
  );
};

const useError = (): ErrorEntry[] | null => {
  return useContext<ErrorEntry[] | null>(ErrorContext);
};

const useErrorDispatch = (): Dispatch => {
  const context = useContext<Dispatch | null>(ErrorDispatchContext);

  if (context === null) {
    throw new Error("useErrorDispatch must be used within a AuthErrorProvider");
  }
  return context;
};

/** Removes a message, for the close button of a persistent one. */
const useErrorDismiss = (): Dismiss => {
  const context = useContext<Dismiss | null>(ErrorDismissContext);

  if (context === null) {
    throw new Error("useErrorDismiss must be used within an ErrorProvider");
  }
  return context;
};

// eslint-disable-next-line react-refresh/only-export-components
export { ErrorProvider, useError, useErrorDismiss, useErrorDispatch };
