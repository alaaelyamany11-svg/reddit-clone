// Turns a flat list of comments into a nested tree.
function buildCommentTree(comments) {
  const byId = new Map();
  const roots = [];

  // Pass 1: index every comment by id, with an empty replies array
  for (const comment of comments) {
    byId.set(comment._id.toString(), { ...comment, replies: [] });
  }

  // Pass 2: attach each comment to its parent (or to roots)
  for (const comment of byId.values()) {
    if (comment.parent) {
      const parent = byId.get(comment.parent.toString());
      if (parent) {
        parent.replies.push(comment);
      } else {
        roots.push(comment); // parent missing: show it at the top instead of losing it
      }
    } else {
      roots.push(comment);
    }
  }

  return roots;
}

module.exports = { buildCommentTree };