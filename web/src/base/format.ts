const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
const dayFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' })
const numberFormat = new Intl.NumberFormat('id-ID')

export const dateTime = (at: number) => dateFormat.format(at)
export const day = (at: number) => dayFormat.format(at)
export const count = (value: number) => numberFormat.format(value)
