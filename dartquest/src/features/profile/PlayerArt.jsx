import {useId} from 'react'
import {skin,hair,shirts} from './playerOptions'

export default function PlayerArt({look,portrait=false}){
  const [tone,cut,color,face,kit,print]=look
  const s=skin[tone], h=hair[color], c=shirts[kit]
  const id=useId().replace(/[^a-zA-Z0-9]/g,'')
  return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox={portrait?'20 0 160 160':'0 0 200 330'} width="400" height={portrait?400:660}>
    <defs>
      <linearGradient id={id+'shirt'} x2=".95" y2=".38">
        <stop stopColor={c}/><stop offset=".46" stopColor="#284257"/><stop offset="1" stopColor="#0d1426"/>
      </linearGradient>
      <radialGradient id={id+'skin'} cx=".36" cy=".35" r=".7">
        <stop stopColor={s}/><stop offset=".7" stopColor={s}/><stop offset="1" stopColor="#411731" stopOpacity=".5"/>
      </radialGradient>
    </defs>
    <g stroke="#101627" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#182338" d="M56 202H144L151 300H111L100 243L89 300H49Z"/>
      <path fill="#384259" stroke="none" d="M60 213L66 213L58 292H53ZM114 225L124 233L129 291H119Z"/>
      <path fill="#ebf1fa" d="M49 296H88L91 315H28Q22 304 49 296ZM112 296H151Q178 304 172 315H109Z"/>
      <path stroke={c} strokeWidth="5" d="M39 312H84M116 312H161"/>
      {cut===1&&<path fill={h} d="M47 61Q48 8 100 11Q153 8 154 67L165 146H35Z"/>}
      <path fill={s} d="M135 167L163 158L171 212Q177 241 154 232L146 213ZM69 160L44 188Q18 191 20 141L42 137L48 150Z"/>
      <path fill={'url(#'+id+'shirt)'} d="M79 115L45 126L31 157L57 170L56 210Q100 220 144 210L143 170L169 157L155 126L121 115Z"/>
      <path d="M35 152L57 163M143 163L165 152M59 205Q106 215 141 205" stroke={c} strokeWidth="5" fill="none"/>
      {print===0&&<path fill={c} stroke="none" d="M59 194L112 148L98 171L142 154L83 207L102 182Z"/>}
      {print===1&&<path stroke={c} strokeWidth="8" d="M63 180L112 143M75 196L137 149"/>}
      <path fill={s} d="M78 97V119L100 143L122 119V97Z"/>
      <path fill="#162137" stroke={c} d="M77 113L100 141L123 113L134 120L116 147L100 141L84 147L66 120Z"/>
      <path fill={s} d="M54 68C32 51 35 93 58 89M146 68C168 51 165 93 142 89"/>
      <path fill={s} d="M51 62Q47 20 100 20Q153 20 149 62L144 92Q137 117 100 122Q63 117 56 92Z"/>
      <path fill={'url(#'+id+'skin)'} stroke="none" d="M51 62Q47 20 100 20Q153 20 149 62L144 92Q137 117 100 122Q63 117 56 92Z"/>
      {cut<4&&<path fill={h} d={[
        'M53 73L40 40L53 42L47 18L67 24Q101 1 144 13L135 21Q164 30 147 73L132 42Q101 57 64 47Z',
        'M49 86Q24 6 101 10Q169 10 151 88L112 34Q94 55 56 64Z',
        'M50 72Q24 8 100 10Q167 13 149 72L136 42H62Z',
        'M51 67Q35 13 100 13Q164 13 149 67L137 43Q102 36 63 43Z'
      ][cut]}/>}
      {cut===2&&<><path fill={c} d="M46 48Q40 7 100 7Q151 7 154 49Z"/><path fill="#1e3347" d="M46 47Q116 26 172 49Q163 60 136 53Q105 46 46 51Z"/></>}
      {face%2===1&&<path fill={h} d="M55 81Q66 104 86 93Q100 89 114 93Q134 104 145 81Q145 123 100 126Q55 123 55 81Z"/>}
      {[78,122].map(x=><g key={x}>
        <path stroke={h} strokeWidth="5" d={x===78?'M66 61L87 64':'M113 64L134 61'}/>
        <ellipse cx={x} cy="77" rx="6" ry="8" fill="#14142a"/>
        <circle cx={x-2} cy="74" r="2.4" fill="white" stroke="none"/>
        {face>1&&<rect x={x-18} y="67" width="36" height="22" rx="9" fill="#77cfff" fillOpacity=".18"/>}
      </g>)}
      {face>1&&<path d="M96 74H104"/>}
      <path fill="none" strokeOpacity=".36" d="M97 84L94 89L101 90"/>
      <path fill="white" d="M86 100Q105 103 116 97Q106 116 86 100Z"/>
      <g transform="rotate(-25 30 127)">
        <path stroke="#bce3f6" strokeWidth="4" d="M30 82V147"/>
        <path fill={c} d="M30 104L19 93V76L30 83L41 76V93Z"/>
        <rect x="25" y="112" width="10" height="32" fill="#c6dcec" rx="4"/>
        <rect x="16" y="123" width="26" height="25" rx="10" fill={s}/>
        <path d="M31 131H41M31 138H40" strokeWidth="2"/>
      </g>
    </g>
  </svg>
}
