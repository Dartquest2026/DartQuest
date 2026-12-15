import {useState} from 'react'
import '../training/Training.css'
import CustomTrainingStatistics from '../training/CustomTrainingStatistics'
import History from './History'

export default function Statistics({activeProfile,onBack}){
  const [history,show]=useState(false)
  if(history)return <History key={activeProfile.id} uid={activeProfile.id} back={()=>show(false)}/>
  return <CustomTrainingStatistics activeProfile={activeProfile} onBack={onBack} onHistory={()=>show(true)}/>
}
