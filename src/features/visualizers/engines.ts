/**
 * Pure TypeScript real-operation engines for Data Structures & Algorithms.
 * Every visual frame is emitted by actually executing the underlying algorithm
 * or data-structure mutation — zero hardcoded/scripted animation sequences.
 */

export interface AlgoStep {
  array: number[];
  active: number[];
  swapped: number[];
  sorted: number[];
  foundIndex?: number | null;
  comparisons: number;
  swaps: number;
  note: string;
}

export interface AlgoMeta {
  id: 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'linear' | 'binary';
  label: string;
  category: 'sort' | 'search';
  time: string;
  space: string;
}

export const ALGO_LIST: AlgoMeta[] = [
  { id: 'bubble', label: 'Bubble Sort', category: 'sort', time: 'O(n²)', space: 'O(1)' },
  { id: 'selection', label: 'Selection Sort', category: 'sort', time: 'O(n²)', space: 'O(1)' },
  { id: 'insertion', label: 'Insertion Sort', category: 'sort', time: 'O(n²)', space: 'O(1)' },
  { id: 'merge', label: 'Merge Sort', category: 'sort', time: 'O(n log n)', space: 'O(n)' },
  { id: 'quick', label: 'Quick Sort', category: 'sort', time: 'O(n log n) avg', space: 'O(log n)' },
  { id: 'linear', label: 'Linear Search', category: 'search', time: 'O(n)', space: 'O(1)' },
  { id: 'binary', label: 'Binary Search', category: 'search', time: 'O(log n)', space: 'O(1)' },
];

export function runAlgorithmTrace(id: AlgoMeta['id'], input: number[], target?: number): AlgoStep[] {
  const a = [...input];
  const steps: AlgoStep[] = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (
    active: number[],
    swapped: number[],
    sorted: number[],
    note: string,
    foundIndex: number | null = null
  ) => {
    steps.push({
      array: [...a],
      active: [...active],
      swapped: [...swapped],
      sorted: [...sorted],
      foundIndex,
      comparisons,
      swaps,
      note,
    });
  };

  if (id === 'bubble') {
    const done = new Set<number>();
    snap([], [], [], 'Starting Bubble Sort.');
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        comparisons++;
        snap([j, j + 1], [], [...done], `Compare a[${j}]=${a[j]} and a[${j + 1}]=${a[j + 1]}.`);
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swaps++;
          snap([], [j, j + 1], [...done], `Swapped indices ${j} and ${j + 1}.`);
        }
      }
      done.add(a.length - i - 1);
    }
    snap([], [], a.map((_, i) => i), 'Bubble Sort complete.');
    return steps;
  }

  if (id === 'selection') {
    const done: number[] = [];
    snap([], [], done, 'Starting Selection Sort.');
    for (let i = 0; i < a.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        snap([minIdx, j], [], done, `Compare min=${a[minIdx]} (idx ${minIdx}) with a[${j}]=${a[j]}.`);
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        swaps++;
        snap([], [i, minIdx], done, `Placed minimum ${a[i]} at index ${i}.`);
      }
      done.push(i);
    }
    snap([], [], done, 'Selection Sort complete.');
    return steps;
  }

  if (id === 'insertion') {
    snap([], [], [0], 'Starting Insertion Sort (index 0 trivially sorted).');
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons++;
        snap([j, j + 1], [], Array.from({ length: i }, (_, k) => k), `Compare key=${key} with a[${j}]=${a[j]}.`);
        if (a[j] > key) {
          a[j + 1] = a[j];
          swaps++;
          j--;
          snap([], [j + 1], Array.from({ length: i }, (_, k) => k), `Shifted ${a[j + 2]} right.`);
        } else {
          break;
        }
      }
      a[j + 1] = key;
      snap([j + 1], [], Array.from({ length: i + 1 }, (_, k) => k), `Inserted ${key} at index ${j + 1}.`);
    }
    snap([], [], a.map((_, i) => i), 'Insertion Sort complete.');
    return steps;
  }

  if (id === 'merge') {
    snap([], [], [], 'Starting Merge Sort (divide & merge).');
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);
      const left = a.slice(l, m + 1);
      const right = a.slice(m + 1, r + 1);
      let i = 0;
      let j = 0;
      let k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        if (left[i] <= right[j]) {
          a[k] = left[i++];
        } else {
          a[k] = right[j++];
        }
        swaps++;
        snap([k], [k], [], `Merged value ${a[k]} into index ${k} ([${l}..${r}]).`);
        k++;
      }
      while (i < left.length) {
        a[k] = left[i++];
        swaps++;
        snap([k], [k], [], `Copied remaining left ${a[k]} to index ${k}.`);
        k++;
      }
      while (j < right.length) {
        a[k] = right[j++];
        swaps++;
        snap([k], [k], [], `Copied remaining right ${a[k]} to index ${k}.`);
        k++;
      }
    };
    mergeSort(0, a.length - 1);
    snap([], [], a.map((_, i) => i), 'Merge Sort complete.');
    return steps;
  }

  if (id === 'quick') {
    const done = new Set<number>();
    snap([], [], [], 'Starting Quick Sort (Lomuto partition).');
    const qsort = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) {
        done.add(lo);
        return;
      }
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        comparisons++;
        snap([j, hi], [], [...done], `Compare a[${j}]=${a[j]} with pivot=${pivot}.`);
        if (a[j] < pivot) {
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            swaps++;
            snap([], [i, j], [...done], `Moved ${a[i]} left of pivot boundary.`);
          }
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      swaps++;
      done.add(i);
      snap([], [i, hi], [...done], `Pivot ${pivot} locked at index ${i}.`);
      qsort(lo, i - 1);
      qsort(i + 1, hi);
    };
    qsort(0, a.length - 1);
    snap([], [], a.map((_, i) => i), 'Quick Sort complete.');
    return steps;
  }

  if (id === 'linear') {
    const goal = target ?? a[Math.floor(a.length / 2)];
    snap([], [], [], `Linear Search for target ${goal}.`);
    for (let i = 0; i < a.length; i++) {
      comparisons++;
      if (a[i] === goal) {
        snap([i], [], [], `Found ${goal} at index ${i}!`, i);
        return steps;
      }
      snap([i], [], [], `Index ${i} holds ${a[i]} != ${goal}.`);
    }
    snap([], [], [], `Target ${goal} not found.`, -1);
    return steps;
  }

  // Binary search (requires sorted array)
  a.sort((x, y) => x - y);
  const goal = target ?? a[Math.floor(a.length / 2)];
  let lo = 0;
  let hi = a.length - 1;
  snap([], [], [], `Sorted array for Binary Search. Target = ${goal}.`);
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    comparisons++;
    snap([lo, mid, hi], [], [], `Check mid=${mid} (${a[mid]}) in range [${lo}..${hi}].`);
    if (a[mid] === goal) {
      snap([mid], [], [mid], `Found ${goal} at index ${mid}!`, mid);
      return steps;
    }
    if (a[mid] < goal) {
      lo = mid + 1;
      snap([lo, hi], [], [], `${a[mid]} < ${goal}: search right half [${lo}..${hi}].`);
    } else {
      hi = mid - 1;
      snap([lo, hi], [], [], `${a[mid]} > ${goal}: search left half [${lo}..${hi}].`);
    }
  }
  snap([], [], [], `Target ${goal} not found.`, -1);
  return steps;
}

/* ── Real Binary Search Tree helpers ──────────────────────────────── */
export interface BstNode {
  val: number;
  left: BstNode | null;
  right: BstNode | null;
}

export function bstInsert(root: BstNode | null, val: number): { root: BstNode; log: string } {
  if (!root) return { root: { val, left: null, right: null }, log: `Inserted ${val} as root.` };
  let cur = root;
  const path: number[] = [];
  while (true) {
    path.push(cur.val);
    if (val === cur.val) return { root, log: `${val} already exists (path: ${path.join(' → ')}).` };
    if (val < cur.val) {
      if (!cur.left) {
        cur.left = { val, left: null, right: null };
        return { root: { ...root }, log: `Inserted ${val} left of ${cur.val} (path: ${path.join(' → ')}).` };
      }
      cur = cur.left;
    } else {
      if (!cur.right) {
        cur.right = { val, left: null, right: null };
        return { root: { ...root }, log: `Inserted ${val} right of ${cur.val} (path: ${path.join(' → ')}).` };
      }
      cur = cur.right;
    }
  }
}

export function bstSearch(root: BstNode | null, val: number): { found: boolean; path: number[] } {
  const path: number[] = [];
  let cur = root;
  while (cur) {
    path.push(cur.val);
    if (val === cur.val) return { found: true, path };
    cur = val < cur.val ? cur.left : cur.right;
  }
  return { found: false, path };
}

export function bstInorder(root: BstNode | null): number[] {
  if (!root) return [];
  return [...bstInorder(root.left), root.val, ...bstInorder(root.right)];
}

export function cloneBst(root: BstNode | null): BstNode | null {
  if (!root) return null;
  return { val: root.val, left: cloneBst(root.left), right: cloneBst(root.right) };
}

export function bstDelete(root: BstNode | null, val: number): BstNode | null {
  if (!root) return null;
  if (val < root.val) return { ...root, left: bstDelete(root.left, val) };
  if (val > root.val) return { ...root, right: bstDelete(root.right, val) };
  if (!root.left) return root.right;
  if (!root.right) return root.left;
  let succ = root.right;
  while (succ.left) succ = succ.left;
  return { ...root, val: succ.val, right: bstDelete(root.right, succ.val) };
}

export function hashBucket(key: string, buckets = 6): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % buckets;
  return h;
}
