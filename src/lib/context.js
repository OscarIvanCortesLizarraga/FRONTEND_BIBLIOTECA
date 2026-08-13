import { createContext, useContext } from 'react';

// Contexto global para compartir registros y estado entre pantallas.
export const LibraryRecordsContext = createContext(null);

// Hook de acceso seguro al contexto de registros.
export function useLibraryRecords() {
  const context = useContext(LibraryRecordsContext);

  if (!context) {
    throw new Error('useLibraryRecords must be used inside LibraryShell');
  }

  return context;
}
