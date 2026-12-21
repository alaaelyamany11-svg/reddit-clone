// Turns the flat list of comments into a tree of replies
function buildCommentTree(comments) {
  const byId = new Map();
  const roots = [];

  for (const comment of comments) {
    byId.set(comment._id.toString(), { ...comment, replies: [] });
  }

  for (const comment of byId.values()) {
    const parent = comment.parent && byId.get(comment.parent.toString());
    if (parent) parent.replies.push(comment);
    else roots.push(comment);
  }

  return roots;
}

module.exports = { buildCommentTree };
