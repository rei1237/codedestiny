import {renderResultSamples} from '@/lib/marketing/render-result-samples.mjs';
import '@/styles/result-samples.css';
import SampleSurface from './SampleSurface';
import MoonReadingSize from './MoonReadingSize';
import {detailTheme} from '../consultations/detail-theme';
import './moon-samples.css';

export default function ResultSamples({ids=[],prefix='service-samples',mode=ids.length?'detail':'comparison'}:{ids?:string[];prefix?:string;mode?:'comparison'|'detail'}) {
  const sample = ids[0] ?? '';
  const theme = sample.startsWith('yn-') ? 'night' : detailTheme(sample);
  return <SampleSurface>
    <div data-moon-samples={mode} data-moon-theme={theme}>
      <MoonReadingSize />
      <div dangerouslySetInnerHTML={{__html:renderResultSamples({ids,compact:ids.length>0,prefix,mode})}} />
    </div>
  </SampleSurface>;
}
