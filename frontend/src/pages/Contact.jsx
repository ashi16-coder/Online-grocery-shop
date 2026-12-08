import { useState } from 'react';
import api from '../services/api';

export default function Contact(){
  const [form,setForm]=useState({name:'',email:'',subject:'',message:''});
  const [result,setResult]=useState('');
  const [loading,setLoading]=useState(false);
  const [isError,setIsError]=useState(false);
  const submit=async e=>{e.preventDefault();setLoading(true);setIsError(false);try{const r=await api.post('/contact',form);setResult(r.data.message);setForm({name:'',email:'',subject:'',message:''});}catch(e){setIsError(true);setResult(e.response?.data?.message||'Unable to send message. Please try again.')}finally{setLoading(false)}};
  return <>
    <section className="page-hero"><div className="container"><small>WE'RE HERE TO HELP</small><h1>Contact FreshMart</h1><p className="mb-0 mt-2">Questions or feedback? Send our team a message.</p></div></section>
    <div className="container py-4 py-lg-5">
      <div className="row g-4 contact-layout">
        <div className="col-lg-5">
          <div className="contact-intro">
            <h2>Let’s talk groceries.</h2>
            <p className="mb-4">Get in touch with our team for shopping, delivery, or account support.</p>
            <div className="contact-detail"><span className="contact-icon" aria-hidden="true">@</span><div><strong>Email</strong><span>hello@freshmart.com</span></div></div>
            <div className="contact-detail"><span className="contact-icon" aria-hidden="true">☎</span><div><strong>Phone</strong><span>+91 98765 43210</span></div></div>
            <div className="contact-detail"><span className="contact-icon" aria-hidden="true">⌖</span><div><strong>Address</strong><span>FreshMart Street, India</span></div></div>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="panel contact-form">
            <h2 className="h4">Send us a message</h2>
            {result&&<div className={`alert ${isError?'alert-danger':'alert-success'}`} role="status">{result}</div>}
            <form onSubmit={submit}>
              <div className="row g-3">
                <div className="col-md-6"><label className="form-label" htmlFor="contact-name">Name</label><input id="contact-name" autoComplete="name" className="form-control" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
                <div className="col-md-6"><label className="form-label" htmlFor="contact-email">Email</label><input id="contact-email" type="email" autoComplete="email" className="form-control" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></div>
                <div className="col-12"><label className="form-label" htmlFor="contact-subject">Subject</label><input id="contact-subject" className="form-control" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} required/></div>
                <div className="col-12"><label className="form-label" htmlFor="contact-message">Message</label><textarea id="contact-message" className="form-control" rows="5" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} required/></div>
              </div>
              <button className="btn btn-success mt-3 px-4" disabled={loading}>{loading?'Sending…':'Send message'}</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </>;
}
