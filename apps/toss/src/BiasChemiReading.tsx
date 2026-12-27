import type {ChemiReading,ChemiReadingTone} from '../../../lib/idol-chemi/index.js';
import './bias-chemi-reading.css';

const Mark=({tone,children}:{tone:ChemiReadingTone;children:string})=><span className={`bias-mark bias-mark-${tone}`}>{children}</span>;

// Render the shared five-step reading. The copy and evidence come from the web engine.
export default function BiasChemiReading({reading}:{reading:ChemiReading}){
  const {summary,steps,roles}=reading;
  return <div className="bias-chemi">
    <section>
      <h3>{reading.label}</h3>
      <div className="bias-summary">
        <p className="bias-summary-head">{summary.headline}</p><p>{summary.text}</p>
        {(summary.best||summary.watch)&&<ul>
          {summary.best&&<li><Mark tone="harmony">찰떡</Mark><span>{summary.best}</span></li>}
          {summary.watch&&<li><Mark tone="friction">스파크</Mark><span>{summary.watch}</span></li>}
        </ul>}
      </div>
      <ol className="bias-steps">{steps.map((step,index)=><li key={step.key}>
        <p className="bias-step-top"><span className="bias-step-no" aria-hidden="true">{index+1}</span><span>{step.label}</span>{step.mark&&<Mark tone={step.mark.tone}>{step.mark.label}</Mark>}</p>
        {step.pair&&<p className="bias-pair"><span><small>나</small>{step.pair.me}</span><i aria-hidden="true">×</i><span><small>최애</small>{step.pair.partner}</span></p>}
        <h4>{step.headline}</h4><p>{step.text}</p>
        <details><summary>어떻게 봤나요?</summary><p>{step.method}</p><p className="muted">근거: {step.evidenceKo}</p></details>
      </li>)}</ol>
    </section>
    {roles.items.length>0&&<section>
      <h3>{roles.label}</h3>
      <ul className="bias-roles">{roles.items.map(role=><li key={role.label}><p className="bias-role-top"><span>{role.label}</span><b>{role.who}</b></p><p>{role.text}</p><p className="muted">근거: {role.evidenceKo}</p></li>)}</ul>
    </section>}
  </div>;
}
