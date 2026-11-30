import { FiShield } from "react-icons/fi";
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
  return c.moderator
    ? <span className="mod"><FiShield /> Moderator</span>
    : <button onClick={() => onJoin(c.name)}>
        {c.joined ? "Leave" : "Join"}
      </button>;
}