// Checkout routes from the supplied chart, extended with practical setup and Bull routes.
const chartRoutes = [
  {
    "rest": 61,
    "fields": [
      "T15",
      "D8"
    ],
    "source": "C1"
  },
  {
    "rest": 61,
    "fields": [
      "S15",
      "S10",
      "D18"
    ],
    "source": "C2"
  },
  {
    "rest": 62,
    "fields": [
      "T10",
      "D16"
    ],
    "source": "C4"
  },
  {
    "rest": 62,
    "fields": [
      "S10",
      "S12",
      "D20"
    ],
    "source": "C5"
  },
  {
    "rest": 63,
    "fields": [
      "T13",
      "D12"
    ],
    "source": "C7"
  },
  {
    "rest": 63,
    "fields": [
      "S13",
      "S10",
      "D20"
    ],
    "source": "C8"
  },
  {
    "rest": 64,
    "fields": [
      "T16",
      "D8"
    ],
    "source": "C10"
  },
  {
    "rest": 64,
    "fields": [
      "S16",
      "S16",
      "D16"
    ],
    "source": "C11"
  },
  {
    "rest": 65,
    "fields": [
      "SB",
      "D20"
    ],
    "source": "C13"
  },
  {
    "rest": 66,
    "fields": [
      "T10",
      "D18"
    ],
    "source": "C16"
  },
  {
    "rest": 66,
    "fields": [
      "S10",
      "S16",
      "D20"
    ],
    "source": "C17"
  },
  {
    "rest": 67,
    "fields": [
      "T17",
      "D8"
    ],
    "source": "C19"
  },
  {
    "rest": 67,
    "fields": [
      "S17",
      "S10",
      "D20"
    ],
    "source": "C20"
  },
  {
    "rest": 68,
    "fields": [
      "T20",
      "D4"
    ],
    "source": "C22"
  },
  {
    "rest": 68,
    "fields": [
      "S20",
      "S16",
      "D16"
    ],
    "source": "C23"
  },
  {
    "rest": 69,
    "fields": [
      "T19",
      "D6"
    ],
    "source": "C25"
  },
  {
    "rest": 69,
    "fields": [
      "S19",
      "S10",
      "D20"
    ],
    "source": "C26"
  },
  {
    "rest": 70,
    "fields": [
      "T18",
      "D8"
    ],
    "source": "C28"
  },
  {
    "rest": 70,
    "fields": [
      "S18",
      "S12",
      "D20"
    ],
    "source": "C29"
  },
  {
    "rest": 71,
    "fields": [
      "T13",
      "D16"
    ],
    "source": "H1"
  },
  {
    "rest": 71,
    "fields": [
      "S13",
      "S18",
      "D20"
    ],
    "source": "H2"
  },
  {
    "rest": 72,
    "fields": [
      "T16",
      "D12"
    ],
    "source": "H4"
  },
  {
    "rest": 72,
    "fields": [
      "S16",
      "S16",
      "D20"
    ],
    "source": "H5"
  },
  {
    "rest": 73,
    "fields": [
      "T19",
      "D8"
    ],
    "source": "H7"
  },
  {
    "rest": 73,
    "fields": [
      "S19",
      "S14",
      "D20"
    ],
    "source": "H8"
  },
  {
    "rest": 74,
    "fields": [
      "T14",
      "D16"
    ],
    "source": "H10"
  },
  {
    "rest": 74,
    "fields": [
      "S14",
      "S20",
      "D20"
    ],
    "source": "H11"
  },
  {
    "rest": 75,
    "fields": [
      "T17",
      "D12"
    ],
    "source": "H13"
  },
  {
    "rest": 75,
    "fields": [
      "S17",
      "S18",
      "D20"
    ],
    "source": "H14"
  },
  {
    "rest": 76,
    "fields": [
      "T20",
      "D8"
    ],
    "source": "H16"
  },
  {
    "rest": 76,
    "fields": [
      "S20",
      "S16",
      "D20"
    ],
    "source": "H17"
  },
  {
    "rest": 77,
    "fields": [
      "T15",
      "D16"
    ],
    "source": "H19"
  },
  {
    "rest": 77,
    "fields": [
      "S15",
      "T10",
      "D16"
    ],
    "source": "H20"
  },
  {
    "rest": 78,
    "fields": [
      "T18",
      "D12"
    ],
    "source": "H22"
  },
  {
    "rest": 78,
    "fields": [
      "S18",
      "S20",
      "D20"
    ],
    "source": "H23"
  },
  {
    "rest": 79,
    "fields": [
      "T19",
      "D11"
    ],
    "source": "H25"
  },
  {
    "rest": 79,
    "fields": [
      "S19",
      "S20",
      "D20"
    ],
    "source": "H26"
  },
  {
    "rest": 80,
    "fields": [
      "T20",
      "D10"
    ],
    "source": "H28"
  },
  {
    "rest": 80,
    "fields": [
      "S20",
      "S20",
      "D20"
    ],
    "source": "H29"
  },
  {
    "rest": 81,
    "fields": [
      "T19",
      "D12"
    ],
    "source": "M1"
  },
  {
    "rest": 81,
    "fields": [
      "S19",
      "T10",
      "D16"
    ],
    "source": "M2"
  },
  {
    "rest": 82,
    "fields": [
      "DB",
      "D16"
    ],
    "source": "M4"
  },
  {
    "rest": 82,
    "fields": [
      "SB",
      "S17",
      "D20"
    ],
    "source": "M5"
  },
  {
    "rest": 83,
    "fields": [
      "T17",
      "D16"
    ],
    "source": "M7"
  },
  {
    "rest": 83,
    "fields": [
      "S17",
      "T10",
      "D18"
    ],
    "source": "M8"
  },
  {
    "rest": 84,
    "fields": [
      "T20",
      "D12"
    ],
    "source": "M10"
  },
  {
    "rest": 84,
    "fields": [
      "S20",
      "T16",
      "D8"
    ],
    "source": "M11"
  },
  {
    "rest": 85,
    "fields": [
      "T15",
      "D20"
    ],
    "source": "M13"
  },
  {
    "rest": 85,
    "fields": [
      "S15",
      "T18",
      "D8"
    ],
    "source": "M14"
  },
  {
    "rest": 86,
    "fields": [
      "T18",
      "D16"
    ],
    "source": "M16"
  },
  {
    "rest": 86,
    "fields": [
      "S18",
      "T20",
      "D4"
    ],
    "source": "M17"
  },
  {
    "rest": 87,
    "fields": [
      "T17",
      "D18"
    ],
    "source": "M19"
  },
  {
    "rest": 87,
    "fields": [
      "S17",
      "T18",
      "D8"
    ],
    "source": "M20"
  },
  {
    "rest": 88,
    "fields": [
      "T20",
      "D14"
    ],
    "source": "M22"
  },
  {
    "rest": 88,
    "fields": [
      "S20",
      "T20",
      "D4"
    ],
    "source": "M23"
  },
  {
    "rest": 89,
    "fields": [
      "T19",
      "D16"
    ],
    "source": "M25"
  },
  {
    "rest": 89,
    "fields": [
      "S19",
      "T18",
      "D8"
    ],
    "source": "M26"
  },
  {
    "rest": 90,
    "fields": [
      "T20",
      "D15"
    ],
    "source": "M28"
  },
  {
    "rest": 90,
    "fields": [
      "S20",
      "T18",
      "D8"
    ],
    "source": "M29"
  },
  {
    "rest": 91,
    "fields": [
      "T17",
      "D20"
    ],
    "source": "R1"
  },
  {
    "rest": 91,
    "fields": [
      "S17",
      "T14",
      "D16"
    ],
    "source": "R2"
  },
  {
    "rest": 92,
    "fields": [
      "T20",
      "D16"
    ],
    "source": "R4"
  },
  {
    "rest": 92,
    "fields": [
      "S20",
      "T16",
      "D12"
    ],
    "source": "R5"
  },
  {
    "rest": 93,
    "fields": [
      "T19",
      "D18"
    ],
    "source": "R7"
  },
  {
    "rest": 93,
    "fields": [
      "S19",
      "T14",
      "D16"
    ],
    "source": "R8"
  },
  {
    "rest": 94,
    "fields": [
      "T18",
      "D20"
    ],
    "source": "R10"
  },
  {
    "rest": 94,
    "fields": [
      "S18",
      "T20",
      "D8"
    ],
    "source": "R11"
  },
  {
    "rest": 95,
    "fields": [
      "T19",
      "D19"
    ],
    "source": "R13"
  },
  {
    "rest": 95,
    "fields": [
      "S19",
      "T20",
      "D8"
    ],
    "source": "R14"
  },
  {
    "rest": 96,
    "fields": [
      "T20",
      "D18"
    ],
    "source": "R16"
  },
  {
    "rest": 96,
    "fields": [
      "S20",
      "T20",
      "D8"
    ],
    "source": "R17"
  },
  {
    "rest": 97,
    "fields": [
      "T19",
      "D20"
    ],
    "source": "R19"
  },
  {
    "rest": 97,
    "fields": [
      "S19",
      "T18",
      "D12"
    ],
    "source": "R20"
  },
  {
    "rest": 98,
    "fields": [
      "T20",
      "D19"
    ],
    "source": "R22"
  },
  {
    "rest": 98,
    "fields": [
      "S20",
      "T18",
      "D12"
    ],
    "source": "R23"
  },
  {
    "rest": 99,
    "fields": [
      "T19",
      "S10",
      "D16"
    ],
    "source": "R25"
  },
  {
    "rest": 100,
    "fields": [
      "T20",
      "D20"
    ],
    "source": "R28"
  },
  {
    "rest": 100,
    "fields": [
      "S20",
      "T20",
      "D10"
    ],
    "source": "R29"
  },
  {
    "rest": 41,
    "fields": [
      "S9",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 42,
    "fields": [
      "S10",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 43,
    "fields": [
      "S11",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 44,
    "fields": [
      "S12",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 45,
    "fields": [
      "S13",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 46,
    "fields": [
      "S14",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 47,
    "fields": [
      "S15",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 48,
    "fields": [
      "S16",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 49,
    "fields": [
      "S17",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 50,
    "fields": [
      "S18",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 51,
    "fields": [
      "S19",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 52,
    "fields": [
      "S20",
      "D16"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 53,
    "fields": [
      "S13",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 54,
    "fields": [
      "S14",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 55,
    "fields": [
      "S15",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 56,
    "fields": [
      "S16",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 57,
    "fields": [
      "S17",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 58,
    "fields": [
      "S18",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 59,
    "fields": [
      "S19",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 60,
    "fields": [
      "S20",
      "D20"
    ],
    "source": "standard-41-60"
  },
  {
    "rest": 41,
    "fields": [
      "SB",
      "D8"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 49,
    "fields": [
      "SB",
      "D12"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 57,
    "fields": [
      "SB",
      "D16"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 61,
    "fields": [
      "SB",
      "D18"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 75,
    "fields": [
      "SB",
      "DB"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 90,
    "fields": [
      "DB",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 68,
    "fields": [
      "S3",
      "SB",
      "D20"
    ],
    "source": "requested-68-variation"
  },
  {
    "rest": 68,
    "fields": [
      "SB",
      "S3",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 64,
    "fields": [
      "SB",
      "S7",
      "D16"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 75,
    "fields": [
      "SB",
      "S10",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 80,
    "fields": [
      "SB",
      "S15",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 83,
    "fields": [
      "S18",
      "SB",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 85,
    "fields": [
      "SB",
      "S20",
      "D20"
    ],
    "source": "bull-build-up"
  },
  {
    "rest": 60,
    "fields": [
      "S10",
      "T10",
      "D10"
    ],
    "source": "shanghai"
  },
  {
    "rest": 60,
    "fields": [
      "T10",
      "S10",
      "D10"
    ],
    "source": "shanghai"
  },
  {
    "rest": 66,
    "fields": [
      "S11",
      "T11",
      "D11"
    ],
    "source": "shanghai"
  },
  {
    "rest": 66,
    "fields": [
      "T11",
      "S11",
      "D11"
    ],
    "source": "shanghai"
  },
  {
    "rest": 72,
    "fields": [
      "S12",
      "T12",
      "D12"
    ],
    "source": "shanghai"
  },
  {
    "rest": 72,
    "fields": [
      "T12",
      "S12",
      "D12"
    ],
    "source": "shanghai"
  },
  {
    "rest": 78,
    "fields": [
      "S13",
      "T13",
      "D13"
    ],
    "source": "shanghai"
  },
  {
    "rest": 78,
    "fields": [
      "T13",
      "S13",
      "D13"
    ],
    "source": "shanghai"
  },
  {
    "rest": 84,
    "fields": [
      "S14",
      "T14",
      "D14"
    ],
    "source": "shanghai"
  },
  {
    "rest": 84,
    "fields": [
      "T14",
      "S14",
      "D14"
    ],
    "source": "shanghai"
  },
  {
    "rest": 90,
    "fields": [
      "S15",
      "T15",
      "D15"
    ],
    "source": "shanghai"
  },
  {
    "rest": 90,
    "fields": [
      "T15",
      "S15",
      "D15"
    ],
    "source": "shanghai"
  },
  {
    "rest": 96,
    "fields": [
      "S16",
      "T16",
      "D16"
    ],
    "source": "shanghai"
  },
  {
    "rest": 96,
    "fields": [
      "T16",
      "S16",
      "D16"
    ],
    "source": "shanghai"
  },
  {
    "rest": 102,
    "fields": [
      "S17",
      "T17",
      "D17"
    ],
    "source": "shanghai"
  },
  {
    "rest": 102,
    "fields": [
      "T17",
      "S17",
      "D17"
    ],
    "source": "shanghai"
  },
  {
    "rest": 108,
    "fields": [
      "S18",
      "T18",
      "D18"
    ],
    "source": "shanghai"
  },
  {
    "rest": 108,
    "fields": [
      "T18",
      "S18",
      "D18"
    ],
    "source": "shanghai"
  },
  {
    "rest": 114,
    "fields": [
      "S19",
      "T19",
      "D19"
    ],
    "source": "shanghai"
  },
  {
    "rest": 114,
    "fields": [
      "T19",
      "S19",
      "D19"
    ],
    "source": "shanghai"
  },
  {
    "rest": 120,
    "fields": [
      "S20",
      "T20",
      "D20"
    ],
    "source": "shanghai"
  },
  {
    "rest": 120,
    "fields": [
      "T20",
      "S20",
      "D20"
    ],
    "source": "shanghai"
  },
  {
    "rest": 80,
    "fields": [
      "T10",
      "T10",
      "D10"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 96,
    "fields": [
      "T12",
      "T12",
      "D12"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 128,
    "fields": [
      "T16",
      "T16",
      "D16"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 144,
    "fields": [
      "T18",
      "T18",
      "D18"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 152,
    "fields": [
      "T19",
      "T19",
      "D19"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 160,
    "fields": [
      "T20",
      "T20",
      "D20"
    ],
    "source": "repeated-triple-build-up"
  },
  {
    "rest": 48,
    "fields": [
      "S12",
      "S12",
      "D12"
    ],
    "source": "single-recovery-build-up"
  },
  {
    "rest": 72,
    "fields": [
      "S18",
      "S18",
      "D18"
    ],
    "source": "single-recovery-build-up"
  },
  {
    "rest": 76,
    "fields": [
      "S19",
      "S19",
      "D19"
    ],
    "source": "single-recovery-build-up"
  }
]


// Deliberate practice routes: familiar setup fields, a double finish, no low triples.
const practiceDoubles = [20,16,18,12,10,8,6,4,3,2,1]
const practiceRoutes = []
for (const double of practiceDoubles) {
 for (const single of [20,19,18,17,16,10,8,7,3]) {
  const rest=single+double*2
  if(rest>=41)practiceRoutes.push({rest,fields:['S'+single,'D'+double]})
 }
 for (const [a,b] of [[20,18],[19,16],[20,19],[17,16],[20,7],[19,8],[18,3]]) {
  const rest=a+b+double*2
  if(rest>=41)practiceRoutes.push({rest,fields:['S'+a,'S'+b,'D'+double]})
 }
 for(const triple of [20,19,18,17,16,15]) {
  practiceRoutes.push({rest:triple*3+double*2,fields:['T'+triple,'D'+double]})
  for(const single of [20,18,16,10,8,7,3]) {
   const rest=triple*3+single+double*2
   if(rest!==99||triple===19)practiceRoutes.push({rest,fields:['T'+triple,'S'+single,'D'+double]})
  }
 }
}
for(const triple of [20,19,18,17,16,15])practiceRoutes.push({rest:triple*3+50,fields:['T'+triple,'DB']})
for(const single of [20,19,18,17,16,10,8,7,3])practiceRoutes.push({rest:single+50,fields:['S'+single,'DB']})
for(const [a,b] of [[20,18],[19,16],[20,7],[18,3]])practiceRoutes.push({rest:a+b+50,fields:['S'+a,'S'+b,'DB']})
practiceRoutes.push({rest:62,fields:['S10','S20','D16']})
// Preferred checkout-table routes for deliberate changes of focus on dart two.
const preferredRoutes = [
 [120,['T20','S20','D20']], [118,['T20','S18','D20']],
 [117,['T20','S17','D20']], [116,['T20','S16','D20']],
 [115,['T20','S15','D20']], [114,['T20','S14','D20']],
 [113,['T20','S13','D20']], [112,['T20','S20','D16']],
 [111,['T19','S14','D20']], [110,['T20','DB']],
 [110,['T20','S18','D16']], [109,['T20','S17','D16']],
 [108,['T20','S16','D16']], [107,['T20','S15','D16']],
 [106,['T20','S14','D16']], [105,['T20','S13','D16']],
 [104,['T20','S12','D16']], [103,['T20','S11','D16']],
 [102,['T20','S10','D16']], [101,['T20','S9','D16']],
 [99,['T19','S10','D16']], [119,['T19','S12','DB']],
 [135,['SB','T20','DB']], [132,['SB','T19','DB']],
 [62,['S10','S20','D16']],
 // Odd first fields simulate the adjustment after an unexpected first dart.
 [61,['S1','S20','D20']], [65,['S5','S20','D20']],
 [57,['S19','S6','D16']], [59,['S3','S16','D20']],
 [55,['S7','S16','D16']], [63,['S19','S12','D16']],
].map(([rest,fields])=>({rest,fields,preferred:true}))
const preferredKeys=new Set(preferredRoutes.map(route=>route.fields.join('|')))
const seen=new Set()
export const FOCUS_CHECKOUT_ROUTES=[...preferredRoutes,...chartRoutes,...practiceRoutes].filter(route=>{
 const key=route.fields.join('|')
 const numbers=route.fields.map(field=>field.slice(1))
 const novelty=route.fields.length===3&&route.fields.some(field=>field.startsWith('T'))&&new Set(numbers).size===1&&key!=='T20|S20|D20'
 // At these rests use the deliberate table routes, rather than arbitrary sums.
 const highSetup=route.rest>=101&&route.rest<=120&&route.fields.length===3
 if(seen.has(key)||novelty||(highSetup&&!preferredKeys.has(key))||route.fields.filter(field=>field.startsWith('T')).length>1)return false
 seen.add(key)
 return true
})
