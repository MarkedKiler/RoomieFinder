import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import roomApi from '../../api/room.api';
import {formatPrice} from '../../utils/roomHelpers';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
export default function MyRoomsPage(){
 const [rooms,setRooms]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(null),[message,setMessage]=useState('');
 const load=async()=>{setLoading(true);setError('');try{const r=await roomApi.getMyRooms();setRooms(r.data||[]);}catch(e){setError(e.message||'Không tải được tin của bạn');}finally{setLoading(false);}};
 useEffect(()=>{load();},[]);
 const statusChange=async(room)=>{setBusy(room.id);setError('');setMessage('');try{const status=room.status==='available'?'rented':'available';const res=await roomApi.updateStatus(room.id,status);const updated=res.data||{...room,status,available_slots:status==='rented'?0:Math.max(room.available_slots||1,1)};setRooms(list=>list.map(r=>r.id===room.id?updated:r));setMessage('Đã thay đổi trạng thái phòng.');}catch(e){setError(e.message);}finally{setBusy(null);}};
 const deleteRoom=async(room)=>{if(!window.confirm(`Xóa tin "${room.title}"? Thao tác này không thể hoàn tác.`))return;setBusy(room.id);setError('');setMessage('');try{await roomApi.deleteRoom(room.id);setRooms(list=>list.filter(r=>r.id!==room.id));setMessage('Đã xóa tin phòng.');}catch(e){setError(e.message);}finally{setBusy(null);}};
 return <div>
 <section className="hero-header"><h1 className="hero-title">Quản lý tin của tôi</h1><p className="hero-subtitle">Chỉnh sửa, đổi trạng thái và xóa tin phòng.</p><Link className="btn btn-primary" to="/dang-tin">Đăng tin mới</Link></section>
 {message&&<p role="status" className="alert alert-success">{message}</p>}
 {error&&<div role="alert" className="alert alert-error">{error} <button className="btn btn-outline btn-sm" onClick={()=>setError('')}>Đóng</button></div>}
 {loading?<Loading message="Đang tải tin của tôi..."/>:rooms.length===0?<div className="card saved-empty"><h3>Bạn chưa có tin phòng nào</h3><Link className="btn btn-primary" to="/dang-tin">Đăng tin</Link></div>:
 <div className="my-room-list">{rooms.map(room=><div className="card my-room-row" key={room.id}>
  <div><Link to={`/rooms/${room.id}`}><strong>{room.title}</strong></Link><p>{room.district} · {formatPrice(room.price)} · {room.status==='available'?`Còn ${room.available_slots??1} chỗ`:'Đã thuê (0 chỗ)'}</p></div>
  <div className="my-room-actions"><Link className="btn btn-outline btn-sm" to={`/rooms/${room.id}/edit`}>Edit</Link><button className="btn btn-outline btn-sm" disabled={busy===room.id} onClick={()=>statusChange(room)}>{room.status==='available'?'Đánh dấu đã thuê':'Đánh dấu còn trống'}</button><button className="btn btn-danger btn-sm" disabled={busy===room.id} onClick={()=>deleteRoom(room)}>Delete</button></div>
 </div>)}</div>}
 </div>;
}
