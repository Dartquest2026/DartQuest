import {createRoot} from 'react-dom/client'
import Home from '../src/features/home/Home'
import Singleplayer from '../src/features/singleplayer/Singleplayer'
import Multiplayer from '../src/features/multiplayer/Multiplayer'
import CampaignModes from '../src/features/campaignModes/CampaignModes'
import Checkout from '../src/features/campaignModes/CheckoutCampaign'
import Rival from '../src/features/campaignModes/RivalCampaign'
import Time from '../src/features/timeChallenge/TimeChallenge'
import Profile from '../src/features/profile/Profile'
import Cards from '../src/features/cards/CardCollection'
import Community from '../src/features/community/Community'
import Training from '../src/features/training/CustomTraining'
import Online from '../src/features/training/OnlineTraining'
import Stats from '../src/features/statistics/Statistics'
import Help from '../src/features/help/HelpContact'
import Ranks from '../src/features/leaderboard/GlobalLeaderboard'
import Settings from '../src/features/settings/Settings'
import BottomNav from '../src/shared/components/BottomNav'
import Standard from '../src/features/standardGames/StandardGame'
import Campaign from '../src/features/campaign/Campaign'
const screens={Home,Singleplayer,Multiplayer,CampaignModes,Checkout,Rival,Time,Profile,Cards,Community,Training,Online,Stats,Help,Ranks,Settings,Standard,Campaign}
const root=createRoot(document.querySelector('#root'))
const profile={id:'preview',name:'Alex',xp:135,coins:42,playerLevel:1}
function show(name){
 const Page=screens[name]
 root.render(<div className="app-shell"><Page freeTraining={name==='Training'} activeProfile={name==='Training'?null:profile} initialPlayers={['Alex']} quick localOnly onBack={()=>show('Home')} onOpenSettings={()=>show('Settings')} onOpenSingleplayer={()=>show('Singleplayer')} onOpenMultiplayer={()=>show('Multiplayer')} onOpenCampaign={()=>show('CampaignModes')} onSelect={mode=>show(({standard:'Campaign',checkout:'Checkout',rival:'Rival',timeChallenge:'Time'})[mode]||'Rival')} onOpenProfile={()=>show('Profile')}/><BottomNav profile={profile} onProfileUpdated={()=>{}} activePage={name.toLowerCase()} onChangePage={id=>show(id[0].toUpperCase()+id.slice(1))}/></div>)
}
window.show=show
window.screens=Object.keys(screens)
show('Home')
