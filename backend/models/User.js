const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true,
            trim: true,
        },
        email:{
            type:String,
            required:true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password:{
            type: String,
            required: true,
        },
        bio:{
            type: String,
            default: "",
        },
        location:{
            type: String,
            default: "",
        },
        skillsToTeach:[
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Skill",
            },
        ],
        skillsToLearn:[
            {
                type: mongoose.Schema.Types.ObjectId,
                ref:"Skill",
            },
        ],
    },
    { timestamps: true}
);
module.exports = mongoose.model("User",userSchema);