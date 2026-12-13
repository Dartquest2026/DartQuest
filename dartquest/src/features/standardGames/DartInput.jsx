import { useState } from 'react'
import { createDart } from './x01Engine'

export default function DartInput({ addDart }) {
  const [segment, setSegment] = useState(20)
  return <>
    <label>Segment<select value={segment} onChange={(event) => setSegment(Number(event.target.value))}>{Array.from({ length: 20 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number}</option>)}</select></label>
      <div className="standard-multipliers"><button type="button" onClick={() => addDart(createDart(segment, 1))}>SINGLE {segment}</button><button type="button" onClick={() => addDart(createDart(segment, 2))}>DOUBLE {segment}</button><button type="button" onClick={() => addDart(createDart(segment, 3))}>TRIPLE {segment}</button></div>
      <div className="standard-specials"><button type="button" onClick={() => addDart(createDart('miss'))}>MISS</button><button type="button" onClick={() => addDart(createDart('bull', 1))}>BULL 25</button><button type="button" onClick={() => addDart(createDart('bull', 2))}>DOUBLE BULL 50</button></div>
  </>
}
