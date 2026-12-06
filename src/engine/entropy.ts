/** Shannon entropy in bits per Unicode character. */
export function shannonEntropy(value: string): number {
  const frequencies = new Map<string, number>()
  let length = 0

  for (const character of value) {
    frequencies.set(character, (frequencies.get(character) ?? 0) + 1)
    length++
  }

  let entropy = 0
  for (const count of frequencies.values()) {
    const probability = count / length
    entropy -= probability * Math.log2(probability)
  }
  return entropy
}

export function isHighEntropySecret(value: string, labelled = false): boolean {
  if (value.length < (labelled ? 12 : 24) || !/^[\w+/=-]+$/.test(value)) return false
  if (labelled) return shannonEntropy(value) >= 3.2

  // Require a mixed alphabet for unlabeled strings to avoid masking ordinary words.
  const alphabets = [/[a-z]/, /[A-Z]/, /\d/, /[_+/=-]/]
  return alphabets.filter(pattern => pattern.test(value)).length >= 3 &&
    shannonEntropy(value) >= 3.8
}
