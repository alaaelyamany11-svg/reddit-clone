import { useState } from "react";
import { FiX } from "react-icons/fi";

const topics = [
  "🎮 Games", "💻 Technology", "⚽ Sports",
  "🍔 Food & Drinks", "🎨 Art", "📚 Education",
  "🎵 Music", "✈️ Travel", "🔬 Science",
  "🎬 Movies & TV", "💼 Business", "🌿 Nature"
];

export default function CreateCommunity({ communities, onCreate, onClose }) {
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("Public");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const titles = [
    "What will your community be about?",
    "What kind of community is this?",
    "Tell us about your community"
  ];

  async function submit(e) {
    e.preventDefault();

    if (step < 2) return setStep(step + 1);

    if (communities.some(c => c.name === name.toLowerCase()))
      return setError("Community already exists.");

    if (saving || !topic ||
      !/^[a-zA-Z0-9_]{3,21}$/.test(name) ||
      !description.trim()) return;

    setSaving(true);
    setError("");

    try {
      await onCreate({
        name: name.toLowerCase(),
        description: description.trim(),
        topic,
        type
      });

      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="community-overlay">
      <form className="community-modal" onSubmit={submit}>
        <div className="cm-row">
          <h2>{titles[step]}</h2>
          <button type="button" onClick={onClose}><FiX /></button>
        </div>

        {step === 0 && <>
          <p>Choose a topic to help people discover your community.</p>

          <div className="topics">
            {topics.map(t => (
              <button type="button" key={t}
                className={topic === t ? "selected" : ""}
                onClick={() => setTopic(t)}>{t}</button>
            ))}
          </div>
        </>}

        {step === 1 && <>
          <p>Decide who can view and contribute.</p>

          {["Public", "Restricted", "Private"].map((t, i) => (
            <label className="type-option" key={t}>
              <input type="radio" checked={type === t}
                onChange={() => setType(t)} />

              <div>
                <strong>{t}</strong>
                <p>{[
                  "Anyone can view and contribute.",
                  "Only approved users can contribute.",
                  "Only approved users can view and contribute."
                ][i]}</p>
              </div>
            </label>
          ))}
          <small>Access restrictions are simulated in this frontend.</small>
        </>}

        {step === 2 && <div className="cm-details">
          <div>
            <input placeholder="Community name"
              value={name} maxLength={21}
              onChange={e => setName(e.target.value)} />

            <small>{name.length}/21</small>

            <textarea placeholder="Description"
              value={description} maxLength={500}
              onChange={e => setDescription(e.target.value)} />

            <small>{description.length}/500</small>

            {error && <p className="cm-error">{error}</p>}
          </div>

          <div className="cm-preview">
            <span className="cm-avatar">r/</span>
            <h3>r/{name.toLowerCase() || "communityname"}</h3>
            <small>1 member</small>
            <p>{description || "Your community description"}</p>
          </div>
        </div>}

        <div className="cm-row cm-footer">
          <small>{["● ○ ○", "○ ● ○", "○ ○ ●"][step]}</small>

          <button type="button"
            onClick={() => step ? setStep(step - 1) : onClose()}>
            {step ? "Back" : "Cancel"}
          </button>

          <button className="primary" disabled={
            saving || (step === 0 ? !topic : step === 2 &&
            (!/^[a-zA-Z0-9_]{3,21}$/.test(name) || !description.trim()))
          }>
            {saving ? "Saving..." : step === 2 ? "Create Community" : "Next"}
          </button>
        </div>
      </form>
    </div>
  );
}