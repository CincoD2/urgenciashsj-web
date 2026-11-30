function normalize(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function words(value: string): string[] {
  return normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];
}

// Distancia de edición que también admite intercambiar dos letras contiguas.
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

export function createResourceSearch(query: string): (fields: string[]) => boolean {
  const terms = words(query);
  return (fields) => {
    const candidates = words(fields.join(' '));
    return terms.every((term) => candidates.some((candidate) => {
      if (candidate.includes(term)) return true;
      // Las siglas y términos cortos requieren coincidencia literal.
      const tolerance = term.length >= 9 ? 2 : term.length >= 5 ? 1 : 0;
      return tolerance > 0 && Math.abs(term.length - candidate.length) <= tolerance
        && editDistance(term, candidate) <= tolerance;
    }));
  };
}
