import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { JoinButton } from "./communities";
import { getInvitations, respondInvitation } from "./communityService";
import { getToken } from "../users/currentUser";

export default function CommunitySearch({ communities, onJoin }) {
  const [search, setSearch] = useState("");
  const [invitations, setInvitations] = useState([]);

  useEffect(() => {
    if(getToken())
      getInvitations().then(setInvitations).catch(e=>alert(e.message));
  }, []);

  async function respond(id, accept) {
    try {
      await respondInvitation(id, accept);
      if(accept) window.location.reload();
      else setInvitations(prev=>prev.filter(c=>c._id!==id));
    } catch(e) {
      alert(e.message);
    }
  }

  const results = communities.filter(c =>
    c.type !== "Private" &&
    c.name.includes(search.toLowerCase().replace(/^r\//, ""))
  );

  return (
    <section className="cm-page">
      <h1>Explore Communities</h1>

      {getToken() && <div className="cm-info">
        <div>
          <strong>Community Invitations ({invitations.length})</strong>

          {!invitations.length && <p>No invitations.</p>}

          {invitations.map(c=>(
            <div className="cm-row" key={c._id}>
              <span>r/{c.name} ({c.type})</span>
              <button onClick={()=>respond(c._id,true)}>Accept</button>
              <button onClick={()=>respond(c._id,false)}>Decline</button>
            </div>
          ))}
        </div>
      </div>}

      <input placeholder="Search communities" value={search}
        onChange={e => setSearch(e.target.value)} />

      {results.map(c => (
        <div className="cm-result" key={c.name}>
          <span className="cm-avatar">r/</span>
          <Link to={`/r/${c.name}`}>
            <strong>r/{c.name}</strong>
            <p>{c.description}</p>
            <small>{c.members.toLocaleString()} members</small>
          </Link>
          <JoinButton c={c} onJoin={onJoin} />
        </div>
      ))}

      {!results.length && <p>No communities found.</p>}
    </section>
  );
}
