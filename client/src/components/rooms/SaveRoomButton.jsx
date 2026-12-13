import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import savedRoomApi from '../../api/savedRoom.api';
import {useAuth} from '../../hooks/useAuth';
export default function SaveRoomButton({roomId,initialSaved=false,onChanged}) {
  const {isAuthenticated}=useAuth();
  const navigate=useNavigate();
  const [saved,setSaved]=useState(initialSaved);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const toggle=async()=>{
    if(!isAuthenticated) {navigate('/login');return;}
    setBusy(true);setError('');
    try {
      if(saved) await savedRoomApi.remove(roomId);
      else await savedRoomApi.save(roomId);
      setSaved(!saved);
      onChanged?.(!saved);
    }catch(err){setError(err.message||'Không cập nhật được danh sách lưu');}
    finally{setBusy(false);}
  };
  return <span className="save-room-action">
    <button type="button" className="btn btn-outline btn-sm" onClick={toggle} disabled={busy}>
      {busy?'Đang xử lý...':saved?'Bỏ lưu':'Lưu tin'}
    </button>
    {error&&<span className="save-room-error" role="alert">{error}</span>}
  </span>;
}
