/** Orang, lembaga, dan jurnal karangan. Kemiripan dengan yang sungguhan tidak disengaja. */
import type { Author } from '../../../shared/api.ts'
import type { Role } from '../../../shared/base.ts'
import { issnCheck, orcidCheck } from '../../../shared/identifiers.ts'

/** Rentang 0000-0000-0000-xxxx berada di luar rentang yang dibagikan ORCID, jadi bukan milik siapa pun. */
function sampleOrcid(serial: number): string {
  const digits = String(serial).padStart(15, '0')
  return (digits + orcidCheck(digits)).match(/.{4}/g)!.join('-')
}

/** ISSN berawalan 9999 sah angka periksanya, tetapi belum pernah dibagikan. */
function sampleIssn(serial: number): string {
  const digits = `9999${serial}`
  return `9999-${serial}${issnCheck(digits)}`
}

const CONTOH = 'Universitas Contoh Nusantara'
const TIMUR = 'Institut Karangan Timur'
const BAHARI = 'Politeknik Rekaan Bahari'

const person = (serial: number, name: string, affiliation: string, listed = true): Author =>
  ({ name, affiliation, orcid: listed ? sampleOrcid(serial) : null })

export const PEOPLE = {
  rimba: person(101, 'Rimba Kertasari', CONTOH),
  wening: person(102, 'Wening Lembaran', TIMUR),
  arka: person(103, 'Arka Naskahwan', BAHARI),
  embun: person(104, 'Embun Paragrafi', CONTOH),
  damar: person(105, 'Damar van Dermaga', BAHARI),
  tirta: person(106, 'Tirta', TIMUR, false),
  kirana: person(107, 'Kirana Penaloka', TIMUR),
  bayu: person(108, 'Bayu Tintamas', BAHARI),
  sekar: person(109, 'Sekar Halamanis', CONTOH),
  lintang: person(110, 'Lintang Aksarani', TIMUR),
  jagat: person(111, 'Jagat Pustakala', CONTOH),
  nila: person(112, 'Nila Margasastra', CONTOH, false),
}
export type PersonKey = keyof typeof PEOPLE

export const ACCOUNTS: { username: string; person: PersonKey; role: Role }[] = [
  { username: 'nila-demo', person: 'nila', role: 'admin' },
  { username: 'lintang-demo', person: 'lintang', role: 'editor' },
  { username: 'jagat-demo', person: 'jagat', role: 'editor' },
  { username: 'kirana-demo', person: 'kirana', role: 'reviewer' },
  { username: 'bayu-demo', person: 'bayu', role: 'reviewer' },
  { username: 'sekar-demo', person: 'sekar', role: 'reviewer' },
  { username: 'rimba-demo', person: 'rimba', role: 'user' },
  { username: 'wening-demo', person: 'wening', role: 'user' },
]

export const JOURNALS = [
  {
    code: 'jki', name: 'Jurnal Karangan Informatika', abbreviation: 'J. Karangan Inform.', issn: sampleIssn(101),
    scope: 'Rekayasa perangkat lunak, pengolahan data, dan interaksi manusia dengan komputer. Jurnal ini karangan, dibuat sebagai contoh.',
  },
  {
    code: 'jkp', name: 'Jurnal Karangan Pendidikan', abbreviation: 'J. Karangan Pendidik.', issn: sampleIssn(202),
    scope: 'Cara mengajar, bahan ajar, dan penilaian di sekolah dan kampus. Jurnal ini karangan, dibuat sebagai contoh.',
  },
  {
    code: 'jkl', name: 'Jurnal Karangan Lingkungan', abbreviation: 'J. Karangan Lingkung.', issn: sampleIssn(303),
    scope: 'Air, pesisir, sampah, dan kehidupan kota yang berkelanjutan. Jurnal ini karangan, dibuat sebagai contoh.',
  },
]
