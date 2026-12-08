import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile(){
  const {user,setUser}=useAuth();
  const [form,setForm]=useState({name:user?.name||'',mobile:user?.mobile||'',address:user?.address||'',password:''});
  const [message,setMessage]=useState('');
  const [isError,setIsError]=useState(false);
  useEffect(() => {
    api.get('/auth/profile').then(r => {
      setForm(current => ({
        ...current,
        name: r.data.user.name || '',
        mobile: r.data.user.mobile || '',
        address: r.data.user.address || ''
      }));
    }).catch(requestError => {
      setIsError(true);
      setMessage(requestError.response?.data?.message || 'Unable to load profile');
    });
  }, []);
  const save=async e=>{
    e.preventDefault();
    setMessage('');
    setIsError(false);
    try{
      const r=await api.put('/auth/profile',form);
      setUser(r.data.user);
      localStorage.setItem('freshmart_user',JSON.stringify(r.data.user));
      setForm(current=>({...current,password:''}));
      setMessage('Profile updated successfully');
    }catch(requestError){
      setIsError(true);
      setMessage(requestError.response?.data?.message||'Update failed');
    }
  };
  return <div className="container py-5"><div className="auth-card auth-card-wide"><h2>My Profile</h2>{message&&<div className={`alert ${isError?'alert-danger':'alert-success'}`} role="status">{message}</div>}<form onSubmit={save}><div className="row g-3"><div className="col-md-6"><label className="form-label" htmlFor="profile-name">Name</label><input id="profile-name" className="form-control" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div><div className="col-md-6"><label className="form-label" htmlFor="profile-mobile">Mobile</label><input id="profile-mobile" className="form-control" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></div><div className="col-12"><label className="form-label" htmlFor="profile-address">Delivery Address</label><textarea id="profile-address" className="form-control" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></div><div className="col-12"><label className="form-label" htmlFor="profile-password">New Password</label><input id="profile-password" type="password" className="form-control" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Leave blank to keep current password"/></div></div><button className="btn btn-success mt-4">Save Changes</button></form></div></div>;
}
