// TSX
import { useState } from 'react';

export function Counter({ start = 0 }: { start?: number }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN((v) => v + 1)}>count: {n}</button>;
}
