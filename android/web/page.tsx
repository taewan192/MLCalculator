'use client';
import {useEffect,useState} from 'react';
import {Crown,Users,Swords,Castle,Settings2,ArrowUpRight,Coins,Globe,Sun,Moon,Check,Shield,Save,RotateCcw,Percent,Split,TriangleAlert} from 'lucide-react';
import {AlertDialog,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogTitle} from '@/components/ui/alert-dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import data from '@/lib/calculator-data.json';
import indonesian from '@/lib/indonesian.json';
import updateCopy from '@/lib/update-copy.json';
import {UsageGuide} from '@/usage-guide';
import {power,number,target,city,upgrade,units,attack,skillAttack,recruitment,formatAmount,estimatePercentileRanks} from '@/lib/calculations';
const catalog: Record<string, Record<string, string>> = {...data.translations, id: indonesian};
const newCopy: Record<string, Record<string, string>> = updateCopy;
const languages: Record<string, string> = {...data.languages, id: 'Bahasa Indonesia'};
const defaults={equipment:'',level:'',attackSkill:'',troops:'',direct:'',cities:'1',start:'1',target:'2',gold:'100',unit:'G',playerLeague:'diamond',recruitLeague:'diamond',production:'',recruitEquipment:'',recruitLevel:'',rank:'',percentile:''};
const inputLabels = {
 equipment:'장비 공격력 (%)', level:'레벨', attackSkill:'skill.points', troops:'병력', direct:'공격력',
 cities:'도시 수', start:'현재 도시 레벨', target:'목표 도시 레벨', gold:'보유 골드',
 production:'부대 생산량', recruitEquipment:'장비 모집 (%)', recruitLevel:'레벨',
 rank:'percentile.rank', percentile:'percentile.percent',
} as const;
type InputField = keyof typeof inputLabels;

class CalculationInputError extends Error {
 constructor(readonly fields: InputField[]) {
  super('Invalid calculation input');
 }
}

function withInputContext<T>(fields: InputField[], calculate: () => T): T {
 try {
  return calculate();
 } catch (error) {
  if (!(error instanceof Error) || error instanceof TypeError || error instanceof ReferenceError) throw error;
  throw new CalculationInputError(fields);
 }
}

export default function Home(){
 const [lang,setLang]=useState('en'),[theme,setTheme]=useState('light'),[tab,setTab]=useState('player'),[mode,setMode]=useState('cost'),[form,setForm]=useState(defaults),[ready,setReady]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false),[result,setResult]=useState<number|null|undefined>(),[attackResult,setAttackResult]=useState<number|null>(null),[recruitResult,setRecruitResult]=useState<{amount:number,percent:number}|null>(null),[cityResult,setCityResult]=useState<Record<string,string>|null>(null);
 const [skillSplit, setSkillSplit] = useState(false);
 const [rankResults, setRankResults] = useState<ReturnType<typeof estimatePercentileRanks> | null>(null);
 const [warning, setWarning] = useState<{fields: InputField[]; open: boolean} | null>(null);
 const t=(key:string)=>newCopy[lang]?.[key] ?? catalog[lang]?.[key] ?? key;
 useEffect(()=>{try{const s=JSON.parse(localStorage.getItem('mlcalculator')||'{}');if(languages[s.lang])setLang(s.lang);if(s.theme==='dark')setTheme('dark');if(s.form&&typeof s.form==='object')setForm({...defaults,...Object.fromEntries(Object.entries(s.form).filter(([k,v])=>k in defaults&&typeof v==='string'))});}catch{}setReady(true)},[]);
 useEffect(()=>{document.documentElement.classList.toggle('dark',theme==='dark');document.documentElement.lang=lang==='fil'?'fil':lang; if(ready){try{localStorage.setItem('mlcalculator',JSON.stringify({lang,theme,form}))}catch{setError('파일을 저장하지 못했습니다. 폴더의 쓰기 권한을 확인하세요.')}}},[lang,theme,form,ready]);
 const update=(key:string,value:string)=>{
  setForm(f=>({...f,[key]:value}));
  setSaved(false);
  setError('');
  if (key === 'rank' || key === 'percentile') {
   setRankResults(null);
   return;
  }
  setResult(undefined);
  setAttackResult(null);
  setRecruitResult(null);
 };
 const field=(key:InputField,hint='0')=><label className="field"><span>{t(inputLabels[key])}</span><Input name={key} value={form[key]} onChange={e=>update(key,e.target.value)} placeholder={hint} inputMode={['troops','direct','production'].includes(key)?'text':'decimal'} autoComplete="off"/></label>;
 function calculate(direct=false) {
  setError('');
  setSaved(false);
  const readNumber = (key: InputField, min=0, integer=false) => withInputContext([key], () => number(form[key], min, integer));
  const readPower = (key: InputField) => withInputContext([key], () => power(form[key]));
  try {
   if (tab === 'player') {
    let totalAttack: number;
    if (direct) {
     totalAttack = readPower('direct');
    } else {
     const equipment = readNumber('equipment');
     const bonusField = skillSplit ? 'attackSkill' : 'level';
     const bonusInput = readNumber(bonusField, skillSplit ? 0 : 1, true);
     const troops = readPower('troops');
     totalAttack = withInputContext(['equipment', bonusField, 'troops'], () => skillSplit
      ? skillAttack(troops, equipment, bonusInput)
      : attack(troops, equipment, bonusInput, form.playerLeague));
    }
    setAttackResult(totalAttack);
    setResult(target(totalAttack));
   } else if (tab === 'percentile') {
    try {
     setRankResults(estimatePercentileRanks(form.rank, form.percentile));
    } catch (error) {
     if (error instanceof Error) {
      if (error.message === 'percentile.rankError') throw new CalculationInputError(['rank']);
      if (error.message === 'percentile.percentError') throw new CalculationInputError(['percentile']);
      if (error.message === 'percentile.rangeError') throw new CalculationInputError(['rank', 'percentile']);
     }
     throw error;
    }
   } else if (tab === 'recruit') {
    const production = readPower('production');
    const equipment = readNumber('recruitEquipment');
    const level = readNumber('recruitLevel', 1, true);
    setRecruitResult(withInputContext(['production', 'recruitEquipment', 'recruitLevel'], () => recruitment(production, equipment, level, form.recruitLeague)));
   } else {
    const cities = readNumber('cities', 1, true);
    const start = readNumber('start', 1, true);
    if (mode === 'cost') {
     const level = readNumber('target', 1, true);
     if (level <= start) throw new CalculationInputError(['target']);
     setCityResult(withInputContext(['target', 'cities', 'start'], () => city(cities, start, level)));
    } else {
     const gold = readNumber('gold') * units[form.unit];
     setCityResult(withInputContext(['gold', 'cities', 'start'], () => upgrade(cities, start, gold)));
    }
   }
  } catch (e) {
   if (e instanceof CalculationInputError) {
    if (tab === 'city') setCityResult(null);
    setWarning({fields: e.fields, open: true});
   } else {
    setError(e instanceof Error ? e.message : '유효한 숫자를 입력하세요.');
   }
  }
 }

 function toggleSkillSplit() {
  setSkillSplit(active => !active);
  setError('');
  setResult(undefined);
  setAttackResult(null);
 }
 const leagueSwitch=(key:'playerLeague'|'recruitLeague')=><Tabs value={form[key]} onValueChange={v=>update(key,String(v))}><TabsList className={'mode-switch league-switch '+key} aria-label={t('리그')}>{(['diamond','platinum'] as const).map(v=><TabsTrigger key={v} value={v}>{t(v==='diamond'?'다이아 & 레전드':'플&골&실')}</TabsTrigger>)}</TabsList></Tabs>;
 const chooseTab=(value:unknown)=>{setTab(String(value));setError('');window.scrollTo({top:0,behavior:'smooth'})};
 return <main className="app-shell"><header className="brand"><div className="brand-mark"><Crown size={23}/></div><div><strong>MLCalculator</strong><span>CITY & PLAYER</span></div><span className="edition">APP</span></header>
 <Tabs value={tab} onValueChange={chooseTab}>
 <TabsContent value="player"><div className="page-heading"><span className="eyebrow">01 / PLAYER</span><h1>{t('Player Stats')}</h1><p>{t('플레이어 능력치 계산 및 저장')}</p></div>
 {!skillSplit && leagueSwitch('playerLeague')}
 <section className="hero-result" aria-live="polite"><div className="hero-line"><span><Swords size={17}/>{t('결과')}</span><span className="live-dot"/></div><div className="level-value">{result===undefined?'—':result===null?'—':<><small>LV.</small>{result}</>}</div><p>{result===undefined?t('계산 대기'):result===null?t('목표 레벨 없음'):t('목표 레벨 {level}').replace('{level}',String(result))}</p><div className="attack-total"><span>{t('총공격력')}</span><strong data-testid="attack-total">{attackResult===null?'—':formatAmount(attackResult)}</strong></div><Shield className="hero-art" aria-hidden="true"/></section>
 <section className="card">
  <div className="card-heading skill-heading">
   <span className="icon-box"><Swords size={20}/></span>
   <h2>{t(skillSplit ? 'skill.heading' : '장비 + 레벨 + 병력')}</h2>
   <Button className="skill-toggle" type="button" variant="outline" aria-pressed={skillSplit} onClick={toggleSkillSplit}>
    <Split size={16}/>{t('skill.toggle')}
   </Button>
  </div>
  <form onSubmit={e=>{e.preventDefault();calculate()}}>
   <div className="field-grid">
    {field('equipment','100')}
    {skillSplit ? field('attackSkill','184') : field('level','1')}
   </div>
   {field('troops','55G, 42.2T, 1.5P')}
   <Button className="primary-action" type="submit">{t('계산')}<ArrowUpRight size={20}/></Button>
  </form>
 </section>
 <section className="card"><div className="card-heading"><h2>{t('공격력 직접 입력')}</h2><ArrowUpRight size={18}/></div><form onSubmit={e=>{e.preventDefault();calculate(true)}}>{field('direct','55G')}<Button className="secondary-action" type="submit">{t('계산')}</Button></form></section>
 <Button className="save-action" variant="ghost" onClick={()=>{try{localStorage.setItem('mlcalculator',JSON.stringify({lang,theme,form}));setSaved(true)}catch{setError('파일을 저장하지 못했습니다. 폴더의 쓰기 권한을 확인하세요.')}}}><Save size={16}/>{t(saved?'저장 완료':'저장')}</Button>
 </TabsContent>
 <TabsContent value="city"><div className="page-heading"><span className="eyebrow">02 / CITY</span><h1>{t('도시 계산기')}</h1></div><Tabs value={mode} onValueChange={v=>{setMode(String(v));setError('');setCityResult(null)}}><TabsList className="mode-switch"><TabsTrigger value="cost">{t('목표 레벨 비용')}</TabsTrigger><TabsTrigger value="gold">{t('보유 골드로 업그레이드')}</TabsTrigger></TabsList></Tabs>
 <section className="card"><div className="card-heading"><span className="icon-box"><Castle size={20}/></span><h2>{t(mode==='cost'?'목표 도시 레벨':'보유 골드')}</h2></div><form onSubmit={e=>{e.preventDefault();calculate()}}><div className="field-grid">{field('cities')}{field('start')}</div>{mode==='cost'?field('target'):<div className="gold-input">{field('gold')}<Select value={form.unit} onValueChange={v=>v&&update('unit',v)}><SelectTrigger aria-label={t('보유 골드')}><SelectValue/></SelectTrigger><SelectContent>{['U','K','M','G','T'].map(u=><SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent></Select></div>}<Button className="primary-action" type="submit">{t('계산')}<ArrowUpRight size={20}/></Button></form></section>
 <section className="gold-result" aria-live="polite"><span><Coins size={18}/>{t('총 필요 골드 / 사용 골드')}</span><strong>{cityResult?.['총 필요 골드 / 사용 골드']||'—'}</strong></section><div className="metrics" aria-live="polite">{['도달 도시 레벨','남은 골드','도시당 성벽','도시당 승점','총 획득 승점','부대 생산량'].map(k=><div className="metric" key={k}><span>{t(k)}</span><strong>{cityResult?.[k]||'—'}</strong></div>)}</div><Button className="save-action" variant="ghost" onClick={()=>{setForm({...form,cities:'1',start:'1',target:'2',gold:'100',unit:'G'});setCityResult(null);setError('')}}><RotateCcw size={16}/>{t('초기화')}</Button></TabsContent>
 <TabsContent value="recruit"><div className="page-heading"><span className="eyebrow">03 / RECRUITMENT</span><h1>{t('예상 모집')}</h1></div>{leagueSwitch('recruitLeague')}
 <section className="hero-result recruit-result" aria-live="polite"><div className="hero-line"><span><Users size={17}/>{t('예상 모집')}</span><span className="live-dot"/></div><div className="level-value" data-testid="recruit-total">{recruitResult?formatAmount(recruitResult.amount,1):'—'}</div><p>{t('총 모집 배율')}: <span data-testid="recruit-percent">{recruitResult?Number(recruitResult.percent.toFixed(4))+'%':'—'}</span></p></section>
 <section className="card"><div className="card-heading"><span className="icon-box"><Users size={20}/></span><h2>{t('모집 정보')}</h2></div><form onSubmit={e=>{e.preventDefault();calculate()}}>{field('production','3G')}<div className="field-grid">{field('recruitEquipment','360')}{field('recruitLevel','110')}</div><Button className="primary-action" type="submit">{t('계산')}<ArrowUpRight size={20}/></Button></form><p className="recruit-note">{t('모집 계산은 입력한 장비 모집과 레벨 보너스의 합계를 적용합니다.')}</p></section></TabsContent>
 <TabsContent value="percentile">
  <div className="page-heading"><h1>{t('percentile.title')}</h1><p>{t('percentile.intro')}</p></div>
  <section className="card">
   <form onSubmit={e=>{e.preventDefault();calculate()}}>
    <div className="field-grid">{field('rank','250')}{field('percentile','6.25')}</div>
    <Button className="primary-action" type="submit">{t('계산')}<ArrowUpRight size={20}/></Button>
   </form>
  </section>
  <div aria-live="polite">
   {rankResults && <section className="card percentile-results" aria-labelledby="percentile-results-title">
    <div className="card-heading"><span className="icon-box"><Percent size={20}/></span><h2 id="percentile-results-title">{t('percentile.results')}</h2></div>
    <dl>{rankResults.map(({band,rank})=><div key={band} data-percentile={band}><dt>{band}%</dt><dd>{rank.toLocaleString(lang)}</dd></div>)}</dl>
    <p className="recruit-note">{t('percentile.note')}</p>
   </section>}
  </div>
 </TabsContent>
 <TabsContent value="settings"><div className="page-heading"><span className="eyebrow">05 / PREFERENCES</span><h1>{t('설정')}</h1><p>{t('언어와 화면을 나에게 맞게')}</p></div><section className="settings-banner"><Settings2 size={36}/><div><strong>MLCalculator</strong><span>YOUR GAME. YOUR WAY.</span></div></section><section className="card"><div className="card-heading"><span className="icon-box"><Globe size={21}/></span><h2>{t('언어')}</h2><span className="count">{Object.keys(languages).length}</span></div><p className="description">{t('언어를 선택하면 모든 화면에 즉시 적용됩니다.')}</p><Select value={lang} onValueChange={v=>v&&setLang(v)}><SelectTrigger className="language-select" aria-label={t('언어')}><SelectValue>{languages[lang]}</SelectValue></SelectTrigger><SelectContent>{Object.entries(languages).map(([code,name])=><SelectItem key={code} value={code}>{name}</SelectItem>)}</SelectContent></Select></section><section className="card"><div className="card-heading"><span className="icon-box"><Sun size={20}/></span><h2>{t('화면 스타일')}</h2></div><Tabs value={theme} onValueChange={v=>setTheme(String(v))}><TabsList className="theme-switch">{['light','dark'].map(m=><TabsTrigger value={m} key={m}><span className={'theme-preview '+m}><span/><i/><i/></span><span className="theme-label">{m==='light'?<Sun size={16}/>:<Moon size={16}/>}<span>{t(m==='light'?'화이트 모드':'다크 모드')}</span>{theme===m&&<Check size={16}/>}</span></TabsTrigger>)}</TabsList></Tabs></section><UsageGuide t={t}/><p className="auto-save"><Check size={15}/>{t('설정이 자동으로 저장됩니다.')}</p></TabsContent>
 {error&&<p role="alert" className="error-message">{t(error)}</p>}
 {warning && (
  <AlertDialog open={warning.open} onOpenChange={open=>setWarning({...warning,open})}>
   <AlertDialogContent className="input-warning" finalFocus={()=>document.querySelector<HTMLInputElement>(`input[name="${warning.fields[0]}"]`)}>
    <div className="warning-icon"><TriangleAlert size={22} aria-hidden="true"/></div>
    <AlertDialogTitle className="warning-title">
     {t('warning.invalid').replace('{fields}', new Intl.ListFormat(lang).format(warning.fields.map(key=>t(inputLabels[key]))))}
    </AlertDialogTitle>
    <AlertDialogDescription>{t('warning.guide')}</AlertDialogDescription>
    <AlertDialogFooter><AlertDialogCancel variant="default">{t('warning.confirm')}</AlertDialogCancel></AlertDialogFooter>
   </AlertDialogContent>
  </AlertDialog>
 )}
 <TabsList className="bottom-nav">{([['player','Player Stats',Swords],['city','도시 계산기',Castle],['recruit','예상 모집',Users],['percentile','percentile.title',Percent],['settings','설정',Settings2]] as const).map(([value,label,Icon])=><TabsTrigger key={value} value={value}><Icon size={21}/><span>{t(label)}</span></TabsTrigger>)}</TabsList>
 </Tabs><footer className="footnote">MLCalculator · CITY & PLAYER</footer></main>
}
