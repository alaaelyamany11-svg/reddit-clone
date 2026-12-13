const mongoose = require("mongoose");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const User = require("../models/User");

async function details(c,user){
  const m=user&&await Membership.findOne({user:user._id,community:c._id});
  const moderator=m?.role==="moderator";
  const approved=moderator||!!m?.approved;
  const filter={community:c._id,pending:{$ne:true}};
  if(c.type!=="Public")filter.$or=[{approved:true},{role:"moderator"}];
  return {...c.toObject(),members:await Membership.countDocuments(filter),joined:!!m&&!m.pending&&(c.type==="Public"||approved),moderator,approved,pending:!!m?.pending,canPost:!!user&&(c.type==="Public"||approved)};
}

exports.create=async(req,res)=>{
  const {name,description,topic,type}=req.body;
  let c;
  await mongoose.connection.transaction(async session=>{
    [c]=await Community.create([{name,description,topic,type,creator:req.user._id}],{session});
    await Membership.create([{user:req.user._id,community:c._id,role:"moderator"}],{session});
  });
  res.status(201).json(await details(c,req.user));
};

exports.search=async(req,res)=>{
  const q=String(req.query.search||"").toLowerCase().replace(/^r\//,"");
  const joined=req.user?await Membership.find({user:req.user._id,$or:[{approved:true},{role:"moderator"}]}).distinct("community"):[];
  const communities=await Community.find({$or:[{type:{$ne:"Private"}},{_id:{$in:joined}}]});
  res.json(await Promise.all(communities.filter(c=>c.name.includes(q)).map(c=>details(c,req.user))));
};

exports.view=async(req,res)=>{
  const c=await Community.findOne({name:req.params.name.toLowerCase()});
  if(!c)return res.sendStatus(404);
  const data=await details(c,req.user);
  if(c.type==="Private"&&!data.approved)return res.sendStatus(403);
  res.json(data);
};

exports.join=async(req,res)=>{
  const c=await Community.findById(req.params.id);
  if(!c)return res.sendStatus(404);
  if(c.type!=="Public")return res.status(403).json({message:"Moderator approval is required to join this community"});
  await Membership.create({user:req.user._id,community:c._id});
  res.json(await details(c,req.user));
};

exports.leave=async(req,res)=>{
  const result=await Membership.deleteOne({user:req.user._id,community:req.params.id,role:"member"});
  if(!result.deletedCount)return res.sendStatus(400);
  res.json({message:"Community left successfully"});
};

exports.approve=async(req,res)=>{
  const user=req.body.userId?await User.findById(req.body.userId):await User.findOne({username:String(req.body.username||"").trim()});
  const community=await Community.findById(req.params.id);
  if(!user)return res.status(404).json({message:"User not found"});
  if(!community)return res.status(404).json({message:"Community not found"});
  await Membership.updateOne({user:user._id,community:community._id},{$set:{approved:true,pending:false},$setOnInsert:{role:"member"}},{upsert:true});
  res.json({message:"Member approved"});
};

exports.requestJoin=async(req,res)=>{
  const c=await Community.findOne({name:req.params.name.toLowerCase()});
  if(!c||c.type==="Public")return res.status(404).json({message:"Community not available for requests"});
  const filter={user:req.user._id,community:c._id};
  const m=await Membership.findOne(filter);
  if(m?.approved||m?.role==="moderator")return res.status(409).json({message:"Already a member"});
  await Membership.updateOne({...filter,approved:{$ne:true},role:{$ne:"moderator"}},{$set:{pending:true},$setOnInsert:{role:"member",approved:false}},{upsert:true});
  res.json({message:"Request sent successfully"});
};

exports.requestStatus=async(req,res)=>{
  const c=await Community.findOne({name:req.params.name.toLowerCase()});
  const pending=c&&await Membership.exists({community:c._id,user:req.user._id,pending:true,approved:{$ne:true}});
  res.json({pending:!!pending});
};

exports.pendingRequests=async(req,res)=>{
  const requests=await Membership.find({community:req.params.id,pending:true,approved:{$ne:true}}).populate("user","username");
  res.json(requests.filter(m=>m.user).map(m=>({_id:m.user._id,username:m.user.username})));
};

exports.rejectRequest=async(req,res)=>{
  const result=await Membership.deleteOne({community:req.params.id,user:req.params.userId,pending:true,approved:{$ne:true},role:"member"});
  if(!result.deletedCount)return res.sendStatus(404);
  res.json({message:"Request rejected"});
};

exports.removePost=async(req,res)=>{
  const {Post,Comment}=mongoose.models;
  if(!Post||!Comment||!Post.schema.path("community")||!Comment.schema.path("post"))return res.sendStatus(501);
  let post;
  await mongoose.connection.transaction(async session=>{
    post=await Post.findOneAndDelete({_id:req.params.postId,community:req.params.id},{session});
    if(post)await Comment.deleteMany({post:post._id},{session});
  });
  if(!post)return res.sendStatus(404);
  res.json({message:"Post removed"});
};

exports.removeComment=async(req,res)=>{
  const {Post,Comment}=mongoose.models;
  if(!Post||!Comment||!Post.schema.path("community")||!Comment.schema.path("post")||!Comment.schema.path("body")||!Comment.schema.path("isDeleted"))return res.sendStatus(501);
  const post=await Post.findOne({_id:req.params.postId,community:req.params.id});
  if(!post)return res.sendStatus(404);
  const comment=await Comment.findOneAndUpdate({_id:req.params.commentId,post:post._id},{isDeleted:true,body:"[removed by moderator]"});
  if(!comment)return res.sendStatus(404);
  res.json({message:"Comment removed"});
};
