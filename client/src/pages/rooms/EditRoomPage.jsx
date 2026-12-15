import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import roomApi from '../../api/room.api';
import { isValidDecimal } from '../../utils/decimalValues';
import {useAuth} from '../../hooks/useAuth';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
export default function EditRoomPage(){
 const {id}=useParams(),navigate=useNavigate(),{user}=useAuth();
 const [form,setForm]=useState(null),[amenities,setAmenities]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;Promise.all([roomApi.getRoomById(id),roomApi.getFilters()]).then(([r,f])=>{
  if(!active)return;const room=r.data;
  if(room.owner_id!==user?.id&&user?.role!=='admin'){setError('Bạn không có quyền sửa tin này');return;}
  setForm({title:room.title||'',price:String(room.price||''),area:String(room.area||''),district:room.district||'',address:room.address||'',description:room.description||'',status:room.status||'available',available_slots:String(room.available_slots??(room.status==='rented'?0:1)),amenity_ids:(room.amenities||[]).map(a=>a.id)});
  setAmenities(f.data?.amenities||[]);
 }).catch(e=>{if(active)setError(e.message||'Không tải được tin');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id,user]);
 const set=(key,value)=>setForm(f=>({...f,[key]:value}));
 const submit=async(e)=>{e.preventDefault();setError('');const slots=Number(form.available_slots);if(form.title.trim().length<5||!isValidDecimal(form.price,100000,999999999999.99)||!isValidDecimal(form.area,5,1000)||form.address.trim().length<5||!form.district.trim()||!Number.isInteger(slots)||slots<0||slots>50){setError('Vui lòng nhập đầy đủ thông tin hợp lệ (số chỗ trống từ 0 đến 50)');return;}setBusy(true);
 try{await roomApi.updateRoom(id,{...form,title:form.title.trim(),price:Number(form.price),area:Number(form.area),available_slots:slots,status:slots===0?'rented':'available',address:form.address.trim(),district:form.district.trim()});navigate('/my-rooms',{replace:true});}catch(e){setError(e.message||'Không thể lưu tin');}finally{setBusy(false);}};
 if(loading)return <Loading message="Đang tải thông tin tin đăng..."/>;
 if(!form)return <ErrorState message={error||'Không tìm thấy tin'}/>;
 return <div className="card room-edit"><h1>Chỉnh sửa tin phòng</h1>{error&&<p role="alert" className="alert alert-error">{error}</p>}
 <form onSubmit={submit}>
 {[["title","Tiêu đề","text"],["price","Giá thuê (VNĐ/tháng)","number"],["area","Diện tích (m²)","number"],["district","Khu vực","text"],["address","Địa chỉ","text"]].map(([key,label,type])=><div key={key} className="form-group"><label className="form-label" htmlFor={key}>{label}</label><input className="form-input" id={key} required type={type} min={key==='price'?'100000':key==='area'?'5':undefined} step={type==='number'?'any':undefined} value={form[key]} onChange={e=>set(key,e.target.value)}/></div>)}
 <div className="form-group"><label className="form-label" htmlFor="description">Mô tả</label><textarea id="description" className="form-textarea" value={form.description} onChange={e=>set('description',e.target.value)}/></div>
 <div className="form-group"><label className="form-label" htmlFor="available_slots">Số chỗ (slot) trống</label><input id="available_slots" className="form-input" type="number" min="0" max="50" step="1" required value={form.available_slots} onChange={e=>set('available_slots',e.target.value)}/><small style={{color:'var(--text-muted)'}}>Khi chỉnh số chỗ về 0 rồi bấm Save, phòng sẽ tự động chuyển sang trạng thái Đã thuê.</small></div>
 <div className="form-group"><label className="form-label" htmlFor="status">Trạng thái</label><select id="status" className="form-select" value={Number(form.available_slots)===0?'rented':form.status} onChange={e=>set('status',e.target.value)} disabled={Number(form.available_slots)===0}><option value="available">Còn trống</option><option value="rented">Đã thuê</option></select></div>
 <div className="form-group"><div className="form-label">Tiện ích</div><div className="amenity-chips">{amenities.map(a=><button key={a.id} type="button" className={`amenity-chip ${form.amenity_ids.includes(a.id)?'selected':''}`} onClick={()=>set('amenity_ids',form.amenity_ids.includes(a.id)?form.amenity_ids.filter(id=>id!==a.id):[...form.amenity_ids,a.id])}>{a.name}</button>)}</div></div>
 <div className="my-room-actions"><button type="submit" className="btn btn-primary" disabled={busy}>{busy?'Đang lưu...':'Save'}</button><Link to="/my-rooms" className="btn btn-outline">Cancel</Link></div>
 </form></div>;
}
