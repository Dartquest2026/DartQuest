const shapes={
  settings:'M3 6h4m4 0h10M3 18h10m4 0h4M9 4a2 2 0 1 0 .01 0M15 16a2 2 0 1 0 .01 0',
  stats:'M4 3v18h17M9 16v-5m5 5V5m5 11V9',
  friends:'M9 3a4 4 0 1 0 .01 0M2 21v-2a7 5 0 0 1 14 0v2m0-17a4 4 0 0 1 0 7m2 3q4 1 4 6',
  campaign:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
  standard:'M4 4l16 16M20 4L4 20M4 4v5m0-5h5m11 0h-5m5 0v5',
  rival:'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M12 7V3m-2 0h4M8 12v2m8-2v2m-6 3h4',
  cameraTest:'M3 7h4l2-3h6l2 3h4v13H3zM12 9a4 4 0 1 0 .01 0',
  timeChallenge:'M12 5a8 8 0 1 0 .01 0M10 2h4m-2 7v5l3 2',
  training:'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v4m0 14v4M1 12h4m14 0h4'
}
export default function ModeIcon({name}){
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[name]||shapes.training}/></svg>
}
