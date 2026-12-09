import { useEffect, useState, type FormEvent } from 'react';
import { m4Api } from '../../api/m4';
import type { Pressoir, QualiteReception, Reception } from '../../api/types';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';

const qualities:QualiteReception[]=['EXCELLENTE','BONNE','MOYENNE','MAUVAISE'];
export function PressPage(){
  const {role,token}=useSession();
  const isPress=role==='RESPONSABLE_PRESSOIR';
  const [press,setPress]=useState<Pressoir>();
  const [dashboard,setDashboard]=useState<{nombreReceptions:number;poidsTotalKg:number;capaciteTraitement:number;capaciteUtilisee:number;capaciteRestante:number;qualites:Record<string,number>}>();
  const [from,setFrom]=useState(''); const [to,setTo]=useState('');
  const [receptions,setReceptions]=useState<Reception[]>([]);
  const [error,setError]=useState<unknown>();
  const [success,setSuccess]=useState('');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [pressForm,setPressForm]=useState({nom:'',adresse:'',capaciteTraitement:0});
  const [receptionForm,setReceptionForm]=useState({tourneeId:'',benneId:'',poids:0,qualite:'BONNE' as QualiteReception});

  useEffect(()=>{
    if(!token)return;
    let active=true;
    async function load(){
      setLoading(true);setError(undefined);setDashboard(undefined);setReceptions([]);setPress(undefined);
      try{
        if(!isPress)return;
        const ownPresses=await m4Api.presses();
        if(!active)return;
        const found=ownPresses.content[0];
        setPress(found);
        if(!found){setError(new Error('Aucun pressoir n’est associé à ce compte. Aucun pressoir existant ne sera attribué automatiquement ; contactez l’administrateur pour vérifier l’association métier.'));return;}
        setPressForm({nom:found.nom,adresse:found.adresse,capaciteTraitement:found.capaciteTraitement});
        const [recent,dash]=await Promise.allSettled([m4Api.receptions(),m4Api.pressDashboard(from||undefined,to||undefined)]);
        if(!active)return;
        if(recent.status==='fulfilled')setReceptions(recent.value.content);else setError(recent.reason);
        if(dash.status==='fulfilled')setDashboard(dash.value);else setError(dash.reason);
      }catch(e){if(active)setError(e)}
      finally{if(active)setLoading(false)}
    }
    void load();
    return ()=>{active=false};
  },[token,isPress,from,to]);

  async function savePress(e:FormEvent){e.preventDefault();if(!press){setError(new Error('Aucun pressoir associé. Faites vérifier l’association par l’administrateur avant toute modification.'));return}setBusy(true);setError(undefined);setSuccess('');try{const result=await m4Api.savePress(pressForm);setPress(result);setSuccess('Les informations du pressoir ont été enregistrées.')}catch(e){setError(e)}finally{setBusy(false)}}
  async function saveReception(e:FormEvent){
    e.preventDefault();if(!press){setError(new Error('Aucun pressoir n’est associé au compte connecté.'));return}
    setBusy(true);setError(undefined);setSuccess('');
    try{await m4Api.addReception({...receptionForm,pressoirId:press.id});const [recent,dash]=await Promise.all([m4Api.receptions(),m4Api.pressDashboard(from||undefined,to||undefined)]);setReceptions(recent.content);setDashboard(dash);setReceptionForm({tourneeId:'',benneId:'',poids:0,qualite:'BONNE'});setSuccess('La réception a été enregistrée et les indicateurs ont été actualisés.')}catch(e){setError(e)}finally{setBusy(false)}
  }

  if(!token||!isPress)return <PermissionNotice roles={['RESPONSABLE_PRESSOIR']}/>;
  return <div className="page-enter">
    <PageTitle kicker="TRANSFORMATION DES OLIVES" title="Pressoir & réceptions" description="Données et actions reliées aux contrôleurs M4. L’accès est vérifié par le serveur selon votre rôle."/>
    {error?<ErrorNotice error={error}/>:null}{success?<SuccessNotice>{success}</SuccessNotice>:null}
    {isPress&&<Card><div className="card-heading"><h2>Activité du pressoir</h2></div><div className="form-grid"><label className="field"><span>Du</span><input type="date" className="field-input" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="field"><span>Au</span><input type="date" className="field-input" value={to} onChange={e=>setTo(e.target.value)}/></label></div>{dashboard&&<><div className="metric-grid"><div><strong>{dashboard.nombreReceptions}</strong><span>Réceptions</span></div><div><strong>{dashboard.poidsTotalKg.toLocaleString()} kg</strong><span>Poids total</span></div><div><strong>{dashboard.capaciteTraitement.toLocaleString()} kg</strong><span>Capacité déclarée</span></div><div><strong>{dashboard.capaciteUtilisee.toLocaleString()} kg</strong><span>Poids reçu</span></div><div><strong>{dashboard.capaciteRestante.toLocaleString()} kg</strong><span>Capacité restante</span></div></div><p>Qualité : {Object.entries(dashboard.qualites).map(([q,n])=>`${q} ${n}`).join(' · ')}</p></>}</Card>}
    <Card><div className="card-heading"><div><span className="eyebrow eyebrow-dark">MON PRESSOIR</span><h2>{press?.nom??(loading?'Chargement…':'Compte pressoir')}</h2></div></div>
      {loading?<Loading/>:isPress&&press?<form className="form-grid" onSubmit={savePress}>
        <label className="field"><span>Nom</span><input className="field-input" required value={pressForm.nom} onChange={e=>setPressForm({...pressForm,nom:e.target.value})}/></label>
        <label className="field"><span>Adresse</span><input className="field-input" required value={pressForm.adresse} onChange={e=>setPressForm({...pressForm,adresse:e.target.value})}/></label>
        <label className="field"><span>Capacité de traitement</span><input type="number" min="1" required className="field-input" value={pressForm.capaciteTraitement||''} onChange={e=>setPressForm({...pressForm,capaciteTraitement:Number(e.target.value)})}/></label>
        <div className="form-actions"><Button disabled={busy}>{busy?'Enregistrement…':'Enregistrer le pressoir'}</Button></div>
      </form>:isPress?<p className="subtle-note">Aucun pressoir associé à ce compte. La gestion et les réceptions sont suspendues jusqu’à la vérification de l’association par l’administrateur.</p>:<p className="subtle-note">La gestion du pressoir et l’enregistrement des réceptions sont réservés au rôle RESPONSABLE_PRESSOIR.</p>}
    </Card>
    {isPress&&press&&<Card><h2>Enregistrer une réception</h2><p className="subtle-note">Le pressoir est associé automatiquement au compte par le backend. La tournée et la benne doivent exister dans leurs modules.</p><form className="form-grid" onSubmit={saveReception}>
      <label className="field"><span>ID tournée</span><input className="field-input" required value={receptionForm.tourneeId} onChange={e=>setReceptionForm({...receptionForm,tourneeId:e.target.value})}/></label>
      <label className="field"><span>ID benne</span><input className="field-input" required value={receptionForm.benneId} onChange={e=>setReceptionForm({...receptionForm,benneId:e.target.value})}/></label>
      <label className="field"><span>Poids reçu (kg)</span><input type="number" min="0.01" step="0.01" required className="field-input" value={receptionForm.poids||''} onChange={e=>setReceptionForm({...receptionForm,poids:Number(e.target.value)})}/></label>
      <label className="field"><span>Qualité</span><select className="field-input" value={receptionForm.qualite} onChange={e=>setReceptionForm({...receptionForm,qualite:e.target.value as QualiteReception})}>{qualities.map(q=><option key={q}>{q}</option>)}</select></label>
      <div className="form-actions"><Button disabled={busy||!press}>{busy?'Enregistrement…':'Enregistrer la réception'}</Button></div>
    </form></Card>}
    {isPress&&press&&<Card className="table-card"><h2>Réceptions récentes</h2>{loading?<Loading/>:receptions.length===0?<Empty>Aucune réception enregistrée pour ce pressoir.</Empty>:<div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Tournée</th><th>Benne</th><th>Poids kg</th><th>Qualité</th></tr></thead><tbody>{receptions.map(r=><tr key={r.id}><td>{new Date(r.dateReception).toLocaleString()}</td><td><code>{r.tourneeId}</code></td><td><code>{r.benneId}</code></td><td>{r.poids}</td><td>{r.qualite}</td></tr>)}</tbody></table></div>}</Card>}
  </div>;
}
