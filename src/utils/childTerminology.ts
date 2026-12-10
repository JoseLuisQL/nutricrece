import type { UserRole } from '@/types';

export interface ChildTerminology {
  isParent: boolean;
  listTitle: string;
  singular: string;
  plural: string;
  pluralCapitalized: string;
  possessivePlural: string;
  addLabel: string;
  addAccessibilityLabel: string;
  registeredCount: (count: number) => string;
  availableCount: (count: number) => string;
}

/**
 * Parents manage their own children, while health and research roles use
 * neutral clinical wording. Keeping these strings centralized avoids mixing
 * "hijos" and "niños" in the same interface.
 */
export function getChildTerminology(role?: UserRole | null): ChildTerminology {
  const isParent = role === 'parent';

  if (isParent) {
    return {
      isParent,
      listTitle: 'Mis Hijos',
      singular: 'hijo/a',
      plural: 'hijos',
      pluralCapitalized: 'Hijos',
      possessivePlural: 'tus hijos',
      addLabel: 'Agregar hijo/a',
      addAccessibilityLabel: 'Agregar hijo o hija',
      registeredCount: (count: number) =>
        `${count} ${count === 1 ? 'hijo registrado' : 'hijos registrados'}`,
      availableCount: (count: number) =>
        `${count} ${count === 1 ? 'hijo disponible' : 'hijos disponibles'}`,
    };
  }

  return {
    isParent,
    listTitle: 'Niños',
    singular: 'niño/a',
    plural: 'niños',
    pluralCapitalized: 'Niños',
    possessivePlural: 'los niños',
    addLabel: 'Agregar niño/a',
    addAccessibilityLabel: 'Agregar niño o niña',
    registeredCount: (count: number) =>
      `${count} ${count === 1 ? 'niño registrado' : 'niños registrados'}`,
    availableCount: (count: number) =>
      `${count} ${count === 1 ? 'niño disponible' : 'niños disponibles'}`,
  };
}
