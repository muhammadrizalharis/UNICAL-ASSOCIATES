/** Pemeriksa nomor ORCID dan ISSN. Hanya menghitung angka periksa, tidak menghubungi siapa pun. */

/** Angka periksa ORCID (ISO 7064 MOD 11-2) untuk 15 angka pertama. */
export function orcidCheck(digits: string): string {
  const total = [...digits].reduce((sum, digit) => (sum + Number(digit)) * 2, 0)
  const check = (12 - (total % 11)) % 11
  return check === 10 ? 'X' : String(check)
}

export function isOrcid(text: string): boolean {
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(text)) return false
  const plain = text.replaceAll('-', '')
  return orcidCheck(plain.slice(0, 15)) === plain[15]
}

/** Rapikan ORCID yang ditempel sebagai alamat atau tanpa tanda hubung. Yang tidak dikenali dikembalikan apa adanya. */
export function tidyOrcid(text: string): string {
  const plain = text.trim().replace(/^https?:\/\/orcid\.org\//i, '').replaceAll(/[\s-]/g, '').toUpperCase()
  return /^\d{15}[\dX]$/.test(plain) ? plain.match(/.{4}/g)!.join('-') : text.trim()
}

/** Angka periksa ISSN (MOD 11 dengan bobot 8 sampai 2) untuk 7 angka pertama. */
export function issnCheck(digits: string): string {
  const total = [...digits].reduce((sum, digit, i) => sum + Number(digit) * (8 - i), 0)
  const check = (11 - (total % 11)) % 11
  return check === 10 ? 'X' : String(check)
}

export function isIssn(text: string): boolean {
  if (!/^\d{4}-\d{3}[\dX]$/.test(text)) return false
  const plain = text.replace('-', '')
  return issnCheck(plain.slice(0, 7)) === plain[7]
}
