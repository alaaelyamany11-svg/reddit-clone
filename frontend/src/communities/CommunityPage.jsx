import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FaReddit } from "react-icons/fa";
import { FiPlus, FiShield, FiMessageCircle, FiUserPlus } from "react-icons/fi";
import { JoinButton } from "./communities";
import { approveMember, requestJoin, requestStatus, getPendingRequests, rejectRequest } from "./communityService";
import { getComments, removeCommentByModerator } from "../components/comments/commentService";

function ModeratorComments({ postId }) {
  const [comments,setComments]=useState([]);

  async function load(){
    try{
      const result=await getComments(postId);
      setComments(result.comments||[]);
    }catch{alert("Unable to load comments.");}
  }

  useEffect(()=>{load();},[postId]);

  function render(list){
    return list.map(c=><div className="cm-comment" key={c._id}>
      <small>u/{c.author}</small>
      <p>{c.body}</p>
      {!c.isDeleted&&<button onClick={async()=>{
        if(!confirm("Remove comment?"))return;
        try{await removeCommentByModerator(c._id,postId);await load();}
        catch{alert("Unable to remove comment.");}
      }}>Remove comment</button>}
      {render(c.replies||[])}
    </div>);
  }

  return <>{render(comments)}</>;
}

function PendingRequests({id}){
  const [requests,setRequests]=useState([]);

  async function load(){
    try{setRequests(await getPendingRequests(id));}
    catch(e){alert(e.message);}
  }

  useEffect(()=>{load();},[id]);

  async function respond(user,approved){
    try{
      if(approved)await approveMember(id,user.username);
      else await rejectRequest(id,user._id);
      if(approved)window.location.reload();
      else await load();
    }catch(e){alert(e.message);}
  }

  return <div className="cm-info">
    <div>
      <strong>Pending Requests ({requests.length})</strong>
      {!requests.length&&<p>No pending requests.</p>}
      {requests.map(u=><div className="cm-row" key={u._id}>
        <span>u/{u.username}</span>
        <button onClick={()=>respond(u,true)}>Approve</button>
        <button onClick={()=>respond(u,false)}>Reject</button>
      </div>)}
    </div>
  </div>;
}

function PrivateRequest({name}){
  const [pending,setPending]=useState(false);

  useEffect(()=>{
    setPending(false);
    requestStatus(name).then(data=>setPending(data.pending)).catch(()=>{});
  },[name]);

  async function send(){
    try{
      await requestJoin(name);
      setPending(true);
    }catch(e){alert(e.message);}
  }

  return <section className="cm-page">
    <h2>r/{name}</h2>
    <p>This community is private or unavailable.</p>
    <button disabled={pending} onClick={send}>
      {pending?"Request Pending":"Request to Join"}
    </button>
  </section>;
}

export default function CommunityPage({communities,onJoin,posts,onRemovePost,renderCreatePost,currentUserId}){
  const {name}=useParams();
  const [showForm,setShowForm]=useState(false);
  const community=communities.find(c=>c.name===name);

  if(!community)return <PrivateRequest key={name} name={name}/>;

  if(community.type==="Private"&&!community.moderator&&!community.approved)
    return <PrivateRequest key={name} name={name}/>;

  const filtered=posts.filter(p=>p.community===`r/${name}`);
  const canPost=community.moderator||community.canPost;

  async function approve(){
    const username=prompt("Enter username to approve:");
    if(!username?.trim())return;
    try{
      await approveMember(community._id,username.trim());
      alert("Member approved successfully!");
      window.location.reload();
    }catch(e){alert(e.message);}
  }

  return <section className="cm-page">
    <div className="cm-row">
      <span className="cm-avatar large">r/</span>
      <h1>r/{community.name}</h1>
      <JoinButton key={community.name} c={community} onJoin={onJoin}/>
    </div>

    <div className="cm-info">
      <div><strong>Community Description</strong><p>{community.description}</p></div>
      <div><strong>{(community.members||0).toLocaleString()}</strong><p>{community.members===1?"Member":"Members"}</p></div>
      <div><strong>{community.type||"Public"}</strong><p>{community.topic||"Community"}</p></div>
      {community.moderator&&<div><FiShield color="#81c995"/><p>Moderator</p></div>}
    </div>

    {community.moderator&&community.type!=="Public"&&
      <PendingRequests id={community._id}/>}

    <div className="cm-row">
      <h3>Posts</h3>
      <div style={{display:"flex",gap:"10px"}}>
        {community.moderator&&community.type!=="Public"&&
          <button onClick={approve}><FiUserPlus/> Approve Member</button>}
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

    {filtered.map(post=>{
      const isOwner=currentUserId&&String(post.authorId)===String(currentUserId);
      return <article className="cm-post" key={post.id}>
        <small>Posted by u/{post.author}</small>
        <h3>{post.title}</h3>
        <p>{post.content}</p>
        <Link to={`/post/${post.id}`} state={{post}}><FiMessageCircle/>Comments</Link>
        {(isOwner||community.moderator)&&<button onClick={async()=>{
          if(confirm("Delete this post?"))await onRemovePost(post.id);
        }}>Delete post</button>}
        {community.moderator&&<ModeratorComments postId={post.id}/>}
      </article>
    })}
  </section>;
}
