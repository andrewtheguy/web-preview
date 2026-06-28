// JavaScript
const primes = [2, 3, 5, 7, 11, 13];
const odd = primes.filter((n) => n % 2 !== 0);
console.log('odd primes:', odd);

export function greet(name = 'world') {
  return `hello, ${name}`;
}
