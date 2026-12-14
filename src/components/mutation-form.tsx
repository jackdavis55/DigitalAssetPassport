"use client";
import type { ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function MutationForm({url,children,submit,upload=false}:{url:string;children:ReactNode;submit:string;upload?:boolean}) {
  const router=useRouter();
  const [pending,setPending]=useState(false);
  const [status,setStatus]=useState("");
  return <form className="filters mutation-form" onSubmit={async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const values=new FormData(form);
    setStatus("");
    setPending(true);
    try{
      const response=await fetch(url,{method:"POST",headers:upload?undefined:{"Content-Type":"application/json"},body:upload?values:JSON.stringify(Object.fromEntries(values))});
      const result=await response.json();
      setStatus(response.ok?"Saved.":result.error??"Unable to save this record.");
      if(response.ok){form.reset();router.refresh();}
    }catch{setStatus("Unable to connect. Try again.");}
    finally{setPending(false);}
  }}>{children}<button disabled={pending} className="primary">{pending?"Saving…":submit}</button><span role="status">{status}</span></form>;
}
