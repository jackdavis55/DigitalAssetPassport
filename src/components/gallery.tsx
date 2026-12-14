"use client";
import { useState } from "react";
import { FileImage } from "./ui";

export type Photo = { id:string; caption:string; alt:string; date:string; organisation:string };
export function Gallery({photos}:{photos:Photo[]}) {
  const [selected,setSelected]=useState(photos[0]?.id??"");
  const [comparison,setComparison]=useState("");
  if(!photos.length) return <div className="empty">No images have been recorded.</div>;
  const left=photos.find(photo=>photo.id===selected)??photos[0];
  const right=photos.find(photo=>photo.id===comparison);
  return <div className="stack">
    <div className="filters"><label>Primary image<select value={selected} onChange={event=>setSelected(event.target.value)}>{photos.map(photo=><option value={photo.id} key={photo.id}>{photo.caption}</option>)}</select></label>
    <label>Compare with<select value={comparison} onChange={event=>setComparison(event.target.value)}><option value="">Select an image</option>{photos.map(photo=><option value={photo.id} key={photo.id}>{photo.caption}</option>)}</select></label></div>
    <div className={right?"grid pair":"stack"}>{[left,right].map((photo,index)=>photo&&<figure key={index} className="panel stack"><FileImage id={photo.id} alt={photo.alt}/><figcaption><h3>{photo.caption}</h3><small>{photo.date} · {photo.organisation}</small></figcaption></figure>)}</div>
    <div className="gallery-thumbs">{photos.map(photo=><button key={photo.id} type="button" onClick={()=>setSelected(photo.id)} aria-pressed={selected===photo.id}><FileImage id={photo.id} alt={photo.alt}/><span>{photo.caption}</span></button>)}</div>
  </div>;
}
