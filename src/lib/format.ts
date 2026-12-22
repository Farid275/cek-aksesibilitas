const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
export const formatDate = (iso: string) => date.format(new Date(iso))

const number = new Intl.NumberFormat('id-ID')
export const formatNumber = (n: number) => number.format(n)

const ROLES: Record<string, string> = {
  link: 'tautan',
  button: 'tombol',
  heading: 'judul',
  img: 'gambar',
  image: 'gambar',
  textbox: 'kolom teks',
  searchbox: 'kolom pencarian',
  combobox: 'kotak pilihan',
  listbox: 'daftar pilihan',
  checkbox: 'kotak centang',
  radio: 'pilihan',
  switch: 'sakelar',
  slider: 'penggeser',
  tab: 'tab',
  menuitem: 'butir menu',
  navigation: 'navigasi',
  main: 'isi utama',
  search: 'pencarian',
  form: 'formulir',
  iframe: 'bingkai',
  video: 'video',
}
export const roleName = (role: string) => ROLES[role] ?? 'elemen'

/** Wilayah halaman memang wajar tanpa nama; kontrol dan gambar tidak. */
export const needsName = (role: string) => !['navigation', 'main', 'search', 'form'].includes(role)
