export function buildMortuaryCaseId(date, sequence) {
  const d = new Date(date);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yy = String(d.getUTCFullYear()).slice(-2);
  const seq = String(sequence).padStart(4, '0');
  return `HMSH/${dd}${mm}${yy}/${seq}`;
}

export function buildTagId(gender, sequence) {
  const cleanedGender = String(gender).toUpperCase();
  const seq = String(sequence).padStart(4, '0');
  return `${cleanedGender}/${seq}`;
}
