import {explainField,getCheckoutAdvice} from './checkoutGuide'

export default function CheckoutRouteOverlay({ score, onClose }) {
  const advice = getCheckoutAdvice(score, 3)
  const primary = advice.routes[0]
  const alternative = advice.routes[1]
  return <div className="rival-checkout-help" role="dialog" aria-modal="true" aria-labelledby="rival-checkout-help-title" onClick={onClose}><section onClick={(event) => event.stopPropagation()}><span>CHECKOUT</span><h2 id="rival-checkout-help-title">{score}</h2>{primary ? <><Route route={primary} />{alternative && <><small>ALTERNATIVE</small><Route route={alternative} /></>}</> : <div className="rival-checkout-setup"><strong>{score} ist kein 3-Dart-Checkout.</strong><p>{advice.setup?.text || 'Stelle dir einen Finish.'}</p></div>}<button type="button" onClick={onClose}>SCHLIESSEN</button></section></div>
}

function Route({ route }) {
  return <div className="rival-checkout-route">{route.map((field, index) => <span key={`${field.notation}-${index}`} title={explainField(field)}><b>{field.notation}</b>{index < route.length - 1 && <i>→</i>}</span>)}</div>
}
