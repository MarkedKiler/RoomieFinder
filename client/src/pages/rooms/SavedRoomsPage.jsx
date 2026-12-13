import {useCallback,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import savedRoomApi from '../../api/savedRoom.api';
import RoomCard from '../../components/rooms/RoomCard';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
export default function SavedRoomsPage(){
 const [rooms,setRooms]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const r=await savedRoomApi.list();setRooms(r.data||[]);}catch(e){setError(e.message||'Không tải được phòng đã lưu');}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 return <div>
   <section className="hero-header"><h1 className="hero-title">Phòng trọ yêu thích</h1><p className="hero-subtitle">Danh sách các phòng trọ bạn đã lưu để liên hệ sau.</p></section>
   {loading?<Loading message="Đang tải danh sách đã lưu..."/>:error?<ErrorState message={error} onRetry={load}/>:rooms.length===0?
    <div className="card saved-empty"><h3>Bạn chưa lưu phòng trọ nào</h3><p>Hãy lưu những tin bạn quan tâm để xem lại tại đây.</p><Link className="btn btn-primary" to="/tim-tro">Khám phá phòng trọ ngay</Link></div>:
    <><p className="room-result-count">Đã lưu {rooms.length} phòng trọ</p><div className="rooms-grid">{rooms.map(room=><RoomCard key={room.id} room={room} initialSaved onSavedChange={saved=>{if(!saved)setRooms(list=>list.filter(x=>x.id!==room.id));}}/>)}</div></>}
 </div>;
}
