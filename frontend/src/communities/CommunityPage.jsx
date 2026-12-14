import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FaReddit } from "react-icons/fa";
import { FiPlus, FiShield, FiMessageCircle, FiUserPlus } from "react-icons/fi";
import { JoinButton } from "./communities";
import * as api from "./communityService";
import { getComments, removeCommentByModerator } from "../components/comments/commentService";

function ModeratorComments({postId}){
  const [comments,setComments]=useState([]);
  const load=()=>getComments(postId).then(d=>setComments(d.comments||[])).catch(console.error);

  useEffect(()=>{load();},[postId]);

  const render=list=>list.map(c=><div className="cm-comment" key={c._id}>
    <small>u/{c.author}</small><p>{c.body}</p>
    {!c.isDeleted&&<button onClick={async()=>{
      if(confirm("Remove comment?")){
        try{await removeCommentByModerator(c._id,postId);load();}
        catch(e){alert(e.message);}
      }
    }}>Remove comment</button>}
    {render(c.replies||[])}
  </div>);

  return <>{render(comments)}</>;
}

function PendingRequests({id}){
  const [users,setUsers]=useState([]);
  const [error,setError]=useState("");

  useEffect(()=>{
    api.getPendingRequests(id).then(setUsers).catch(e=>setError(e.message));
  },[id]);

  async function respond(u,approve){
    try{
      if(approve)await api.approveMember(id,u.username);
      else await api.rejectRequest(id,u._id);
      window.location.reload();
    }catch(e){setError(e.message);}
  }

  return <div className="cm-info"><div>
    <strong>Pending Requests ({users.length})</strong>
    {error?<p>{error}</p>:!users.length&&<p>No pending requests.</p>}
    {users.map(u=><div className="cm-row" key={u._id}>
      <span>u/{u.username}</span>
      <button onClick={()=>respond(u,true)}>Approve</button>
      <button onClick={()=>respond(u,false)}>Reject</button>
    </div>)}
  </div></div>;
}

function PrivateRequest({name}){
  const [pending,setPending]=useState(false);
  useEffect(()=>{
    api.requestStatus(name).then(d=>setPending(d.pending)).catch(()=>{});
  },[name]);

  return <section className="cm-page">
    <h2>r/{name}</h2><p>This community is private or unavailable.</p>
    <button disabled={pending} onClick={()=>
      api.requestJoin(name).then(()=>setPending(true)).catch(e=>alert(e.message))
    }>{pending?"Request Pending":"Request to Join"}</button>
  </section>;
}

export default function CommunityPage({communities,onJoin,posts,onRemovePost,renderCreatePost,currentUserId}){
  const {name}=useParams();
  const [showForm,setShowForm]=useState(false);
  const c=communities.find(c=>c.name===name);

  useEffect(()=>setShowForm(false),[name]);

  if(!c||(c.type==="Private"&&!c.moderator&&!c.approved))
    return <PrivateRequest key={name} name={name}/>;

  const filtered=posts.filter(p=>p.community===`r/${name}`);
  const canPost=c.moderator||c.canPost;
  const canInvite=c.moderator&&c.type!=="Public";

  function invite(){
    const username=prompt("Enter username to invite:");
    if(username?.trim())api.inviteMember(c._id,username.trim())
      .then(()=>alert("Invitation sent!")).catch(e=>alert(e.message));
  }

  return <section className="cm-page">
    <div className="cm-row">
      <span className="cm-avatar large">r/</span>
      <h1>r/{c.name}</h1>
      <JoinButton key={name} c={c} onJoin={onJoin}/>
    </div>

    <div className="cm-info">
      <div><strong>Community Description</strong><p>{c.description}</p></div>

      <div>
        {c.moderator?<Link to={`/r/${name}/members`}
          style={{color:"inherit",textDecoration:"none"}}>
          <strong>{c.members||0}</strong>
          <p style={{textDecoration:"underline"}}>{c.members===1?"Member":"Members"}</p>
        </Link>:<>
          <strong>{c.members||0}</strong>
          <p>{c.members===1?"Member":"Members"}</p>
        </>}
      </div>

      <div><strong>{c.type||"Public"}</strong><p>{c.topic}</p></div>
      {c.moderator&&<div><FiShield color="#81c995"/><p>Moderator</p></div>}
    </div>

    {canInvite&&<PendingRequests key={c._id} id={c._id}/>}

    <div className="cm-row">
      <h3>Posts</h3>
      <div style={{display:"flex",gap:10}}>
        {canInvite&&<button onClick={invite}><FiUserPlus/> Invite Member</button>}
        {canPost&&<button onClick={()=>setShowForm(!showForm)}>
          <FiPlus/>{showForm?"Cancel":"Create Post"}
        </button>}
      </div>
    </div>

    {showForm&&canPost&&renderCreatePost?.(name)}

    {!filtered.length&&<div className="cm-empty">
      <FaReddit size={75} color="#ff4500"/>
      <h3>No posts yet</h3>
      <p>Be the first to start a conversation.</p>
    </div>}

    {filtered.map(p=><article className="cm-post" key={p.id}>
      <small>Posted by u/{p.author}</small>
      <h3>{p.title}</h3><p>{p.content}</p>
      <Link to={`/post/${p.id}`} state={{post:p}}><FiMessageCircle/>Comments</Link>
      {(c.moderator||(currentUserId&&String(p.authorId)===String(currentUserId)))&&
        <button onClick={()=>confirm("Delete this post?")&&onRemovePost(p.id)}>Delete post</button>}
      {c.moderator&&<ModeratorComments postId={p.id}/>}
    </article>)}
  </section>;
}
