import type { PyTypeTag } from '../types/schema';

const GLYPH: Record<PyTypeTag, string> = {
  int: '#',
  float: '#',
  str: '""',
  bool: '⊤⊥',
  NoneType: '∅',
  list: '[]',
  dict: '{:}',
  tuple: '(,)',
  set: '{}',
  function: 'fn',
  object: 'obj',
  file: 'io',
};

export function TypeChip({ typeName }: { typeName: PyTypeTag }) {
  return (
    <span className="type-chip" data-type={typeName}>
      <span aria-hidden="true">{GLYPH[typeName] ?? '·'}</span>
      <span>{typeName}</span>
    </span>
  );
}
