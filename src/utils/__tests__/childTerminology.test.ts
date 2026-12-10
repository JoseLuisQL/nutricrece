import { getChildTerminology } from '../childTerminology';

describe('getChildTerminology', () => {
  it('uses family-centered wording for parent users', () => {
    const terminology = getChildTerminology('parent');

    expect(terminology.isParent).toBe(true);
    expect(terminology.listTitle).toBe('Mis Hijos');
    expect(terminology.plural).toBe('hijos');
    expect(terminology.possessivePlural).toBe('tus hijos');
    expect(terminology.registeredCount(1)).toBe('1 hijo registrado');
    expect(terminology.registeredCount(2)).toBe('2 hijos registrados');
  });

  it('uses neutral clinical wording for non-parent users', () => {
    const terminology = getChildTerminology('health_tech');

    expect(terminology.isParent).toBe(false);
    expect(terminology.listTitle).toBe('Niños');
    expect(terminology.plural).toBe('niños');
    expect(terminology.possessivePlural).toBe('los niños');
    expect(terminology.availableCount(1)).toBe('1 niño disponible');
    expect(terminology.availableCount(2)).toBe('2 niños disponibles');
  });

  it('uses neutral clinical wording when the role is unknown', () => {
    expect(getChildTerminology(null).listTitle).toBe('Niños');
    expect(getChildTerminology(undefined).listTitle).toBe('Niños');
  });
});
