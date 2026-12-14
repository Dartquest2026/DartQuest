import { bullsHistory } from './bullsHistory.js'
import { CUSTOM_GAMES, aroundVariant } from './customTrainingRules.js'
import { trainingTimeline } from './trainingTimelineData.js'
import { visitStatistics, visitTimelineSeries } from './trainingVisits.js'
import { TRAINING_VISITS_COLOR } from './trainingChartColors.js'

// Send only the plotted aggregates, never profile data or raw session records.
export function hubCharts(rows, game, minutes, focusSize, includeBull) {
  const title = CUSTOM_GAMES.find(g => g.id === game)?.title
  if (!title) return null
  const visits = row => visitStatistics({ ...row.payload, game })
  const withVisits = rows.filter(visits)
  const variant = game === 'around-the-clock' ? aroundVariant(includeBull)
    : minutes + ' Min' + (game === 'focus-switch' ? ' · ' + focusSize + ' Ziele' : '')
  function pack({ recent, series }) {
    return {
      dates: recent.map(r => new Date(r.created_at).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' })),
      series: series.map(m => ({
        label: m.label, color: m.color, max: m.maximum,
        best: m.record ? m.value(m.record) : null,
        unit: m.id === 'time' ? 'ms' : m.id === 'accuracy' ? '%' : '',
        values: recent.map(r => m.available && !m.available(r) ? null : m.value(r)),
      })),
    }
  }
  let main
  if (game === 'bulls-warm-up') {
    const { recent, singleRecord, doubleRecord, ceiling } = bullsHistory(rows)
    main = pack({ recent, series: [
      { label:'S25', color:'#8be8b7', maximum:ceiling, record:singleRecord, value:r=>r.payload.singleBull },
      { label:'D25', color:'#f18a96', maximum:ceiling, record:doubleRecord, value:r=>r.payload.doubleBull },
      { label:'Aufnahmen', color:TRAINING_VISITS_COLOR, maximum:ceiling, value:r=>visits(r)?.total ?? null },
    ] })
  } else main = pack(trainingTimeline(rows, game))
  const attempts = pack(trainingTimeline(withVisits, game, null, visitTimelineSeries(game)))
  return { mode:'Trainingsstatistik', progress:title + ' · ' + variant, charts:[main, attempts] }
}
