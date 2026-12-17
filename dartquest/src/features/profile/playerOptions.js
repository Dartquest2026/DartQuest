export const skin=['#ffcf99','#df9464','#ad613d','#733d30','#462923']
export const hair=['#241929','#74372a','#ecb553','#bdc6dd','#cd445c']
export const shirts=['#27e4af','#54baff','#fa624a','#ffca41','#bb89ff','#ff639e']
export const styles=[
  ['Teint',skin],['Frisur',['Tolle','Lang','Cap','Kurz','Glatt rasiert']],
  ['Haarfarbe',hair],['Gesicht',['Klassisch','Bart','Brille','Bart & Brille']],
  ['Trikot',shirts],['Muster',['Blitz','Streifen','Pur']]
]
export function validateLook(value){
  return styles.map(([,options],i)=> Number.isInteger(value?.[i]) && options[value[i]] ? value[i] : 0)
}
