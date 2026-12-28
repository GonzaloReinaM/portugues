/** Si la versión `a` es más nueva que la `b`. Las dos llevan tres números. */
export function esMayor(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}
