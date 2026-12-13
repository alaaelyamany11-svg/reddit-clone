import { useState } from "react";
import { FiShield } from "react-icons/fi";
import { requestJoin } from "./communityService";
import "./communities.css";

export { default } from "./CreateCommunity";
export { default as CommunityPage } from "./CommunityPage";
export { default as CommunitySearch } from "./CommunitySearch";

export const initialCommunities = [
  { name: "programming", description: "Discuss programming.", members: 1200, joined: true, moderator: true },
  { name: "technology", description: "Technology news.", members: 850, joined: false },
  { name: "gaming", description: "Discuss video games.", members: 950, joined: false }
];

export function JoinButton({ c, onJoin }) {
  const [pending,setPending]=useState(false);

  async function sendRequest(){
    try{
      await requestJoin(c.name);
      setPending(true);
    }catch(e){alert(e.message);}
  }

  if(c.moderator)
    return <span className="mod"><FiShield/> Moderator</span>;

  if(c.joined)
    return <button onClick={()=>onJoin(c.name)}>Leave</button>;

  if(c.pending||pending)
    return <button disabled>Request Pending</button>;

  if(c.type==="Restricted"||c.type==="Private")
    return <button onClick={sendRequest}>Request to Join</button>;

  return <button onClick={()=>onJoin(c.name)}>Join</button>;
}
