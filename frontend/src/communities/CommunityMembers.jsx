import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiUser, FiShield } from "react-icons/fi";
import { getMembers, removeMember } from "./communityService";

export default function CommunityMembers({communities}){
  const {name}=useParams();
  const c=communities.find(c=>c.name===name);
  const [members,setMembers]=useState([]);
  const [search,setSearch]=useState("");
  const [error,setError]=useState("");

  useEffect(()=>{
    if(c?.moderator)
      getMembers(c._id).then(setMembers).catch(e=>setError(e.message));
  },[c?._id,c?.moderator]);

  async function remove(u){
    if(!confirm(`Remove u/${u.username}?`))return;
    try{
      await removeMember(c._id,u._id);
      setMembers(list=>list.filter(m=>m._id!==u._id));
    }catch(e){setError(e.message);}
  }

  if(!c?.moderator)
    return <section className="cm-page">
      <Link to={`/r/${name}`}>Back to community</Link>
      <p>Community unavailable or access denied.</p>
    </section>;

  return <section className="cm-page">
    <Link to={`/r/${name}`} className="back-link">
      <FiArrowLeft/> Back to community
    </Link>

    <h1>Community Members ({members.length})</h1>
    <p>r/{name}</p>

    <input placeholder="Search members..." value={search}
      onChange={e=>setSearch(e.target.value)}
      style={{width:"100%",padding:12,borderRadius:20,marginBottom:20}}/>

    {error&&<p>{error}</p>}

    {members.filter(u=>u.username.toLowerCase().includes(search.toLowerCase()))
      .map(u=><div className="cm-info" key={u._id}
        style={{display:"flex",alignItems:"center",gap:15}}>
        {u.role==="moderator"?<FiShield size={25} color="#81c995"/>:<FiUser size={25}/>}

        <div style={{flex:1}}>
          <strong>u/{u.username}</strong>
          <p>{u.role==="moderator"?"Moderator":"Member"}</p>
        </div>

        {u.role==="member"&&
          <button onClick={()=>remove(u)}>Remove</button>}
      </div>)}
  </section>;
}