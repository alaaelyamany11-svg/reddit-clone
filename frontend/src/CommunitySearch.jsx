import { useState } from "react";
import { Link } from "react-router-dom";
import { JoinButton } from "./communities";

export default function CommunitySearch({ communities, onJoin }) {
  const [search, setSearch] = useState("");

  const results = communities.filter(c =>
    c.type !== "Private" &&
    c.name.includes(search.toLowerCase().replace(/^r\//, ""))
  );

  return (
    <section className="cm-page">
      <h1>Explore Communities</h1>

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